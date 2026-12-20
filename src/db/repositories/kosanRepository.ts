import { dbService } from '../database';
import { SEED_PERIODS, SEED_ROOM_TYPES, SEED_ROOMS, SEED_SK_CLAUSES, SEED_TRANSACTIONS } from '../seed';

import type {
  BuildingName,
  InventoryCondition,
  PaymentMethod,
  PaymentStatus,
  Period,
  RentTransaction,
  ResidentContact,
  Room,
  RoomInventoryItem,
  RoomType,
} from '@/types/models';
import { getShortMonthLabel } from '@/utils/formatters';

const STORAGE_KOSAN_KEY = 'kgs_fallback_kosan_v1';

export interface KosanSnapshot {
  periods: Period[];
  activePeriodKey: string;
  roomTypes: RoomType[];
  rooms: Room[];
  transactions: RentTransaction[];
  skClauses: string[];
}

function getDefaultSnapshot(): KosanSnapshot {
  return {
    periods: SEED_PERIODS.map((p) => ({ ...p })),
    activePeriodKey: '2026-12',
    roomTypes: SEED_ROOM_TYPES.map((rt) => ({ ...rt, defaultItems: [...rt.defaultItems] })),
    rooms: SEED_ROOMS.map((r) => ({
      ...r,
      resident: r.resident ? { ...r.resident } : null,
      contacts: r.contacts.map((c) => ({ ...c })),
      inventory: r.inventory.map((i) => ({ ...i })),
    })),
    transactions: SEED_TRANSACTIONS.map((t) => ({ ...t })),
    skClauses: [...SEED_SK_CLAUSES],
  };
}

function saveFallbackSnapshot(snapshot: KosanSnapshot): void {
  try {
    localStorage.setItem(STORAGE_KOSAN_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota errors
  }
}

function loadFallbackSnapshot(): KosanSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KOSAN_KEY);
    if (raw) return JSON.parse(raw) as KosanSnapshot;
  } catch {
    // Ignore parse errors
  }
  return getDefaultSnapshot();
}

export const kosanRepository = {
  async loadAll(): Promise<KosanSnapshot> {
    if (!dbService.isAvailable()) {
      return loadFallbackSnapshot();
    }

    const periodRows = await dbService.query<{
      month_key: string;
      label: string;
      start_date: string;
      end_date: string;
      is_active: number;
    }>('SELECT month_key, label, start_date, end_date, is_active FROM periods ORDER BY start_date ASC');

    const periods: Period[] = periodRows.map((p) => ({
      key: p.month_key,
      label: p.label,
      short: getShortMonthLabel(p.start_date),
      startDate: p.start_date,
      endDate: p.end_date,
      isActive: p.is_active === 1,
    }));

    const activePeriod = periods.find((p) => p.isActive) ?? periods[periods.length - 1];

    const rtRows = await dbService.query<{
      id: string;
      name: string;
      price: number;
      description: string;
      default_items_json: string;
    }>('SELECT id, name, price, description, default_items_json FROM room_types');

    const roomTypes: RoomType[] = rtRows.map((rt) => ({
      id: rt.id,
      name: rt.name,
      price: rt.price,
      desc: rt.description ?? '',
      defaultItems: JSON.parse(rt.default_items_json || '[]') as string[],
    }));

    const roomRows = await dbService.query<{
      id: string;
      building: BuildingName;
      floor: number;
      type_id: string;
      occupied: number;
      sk_signed: number;
      sk_signature_b64: string | null;
      sk_signed_at: string | null;
    }>(
      'SELECT id, building, floor, type_id, occupied, sk_signed, sk_signature_b64, sk_signed_at FROM rooms ORDER BY id ASC',
    );

    const residentRows = await dbService.query<{
      room_id: string;
      name: string;
      phone: string;
      job: string;
      due_day: number;
      check_in_date: string;
    }>('SELECT room_id, name, phone, job, due_day, check_in_date FROM residents');

    const contactRows = await dbService.query<{
      id: string;
      room_id: string;
      name: string;
      relation: string;
      phone: string;
    }>('SELECT id, room_id, name, relation, phone FROM resident_contacts');

    const invRows = await dbService.query<{
      id: string;
      room_id: string;
      item_name: string;
      qty: number;
      condition: InventoryCondition;
    }>('SELECT id, room_id, item_name, qty, condition FROM room_inventory');

    const residentMap = new Map(residentRows.map((r) => [r.room_id, r]));

    const rooms: Room[] = roomRows.map((r) => {
      const res = residentMap.get(r.id);
      return {
        id: r.id,
        building: r.building,
        floor: r.floor,
        typeId: r.type_id,
        occupied: r.occupied === 1,
        dueDay: res?.due_day ?? 5,
        resident:
          r.occupied === 1 && res
            ? {
                name: res.name,
                phone: res.phone,
                job: res.job ?? '',
                checkIn: res.check_in_date,
              }
            : null,
        contacts: contactRows
          .filter((c) => c.room_id === r.id)
          .map((c) => ({ id: c.id, name: c.name, relation: c.relation, phone: c.phone })),
        inventory: invRows
          .filter((i) => i.room_id === r.id)
          .map((i) => ({ id: i.id, name: i.item_name, qty: i.qty ?? 1, condition: i.condition })),
        skSigned: r.sk_signed === 1,
        skSignedAt: r.sk_signed_at,
        skSignatureData: r.sk_signature_b64,
      };
    });

    const txRows = await dbService.query<{
      id: string;
      month_key: string;
      room_id: string;
      resident_name: string;
      amount: number;
      status: PaymentStatus;
      method: PaymentMethod | null;
      paid_date: string | null;
      proof_image_b64: string | null;
    }>(
      'SELECT id, month_key, room_id, resident_name, amount, status, method, paid_date, proof_image_b64 FROM rent_transactions ORDER BY created_at DESC',
    );

    const transactions: RentTransaction[] = txRows.map((tx) => ({
      id: tx.id,
      monthKey: tx.month_key,
      roomId: tx.room_id,
      residentName: tx.resident_name,
      amount: tx.amount,
      status: tx.status,
      method: tx.method,
      date: tx.paid_date,
      proof: tx.proof_image_b64,
    }));

    const clauseRows = await dbService.query<{ clause_text: string }>(
      'SELECT clause_text FROM agreement_clauses ORDER BY sort_order ASC, id ASC',
    );
    const skClauses = clauseRows.map((c) => c.clause_text);

    return {
      periods: periods.length > 0 ? periods : SEED_PERIODS,
      activePeriodKey: activePeriod?.key ?? '2026-12',
      roomTypes: roomTypes.length > 0 ? roomTypes : SEED_ROOM_TYPES,
      rooms: rooms.length > 0 ? rooms : SEED_ROOMS,
      transactions,
      skClauses: skClauses.length > 0 ? skClauses : SEED_SK_CLAUSES,
    };
  },

  syncFallback(snapshot: KosanSnapshot): void {
    if (!dbService.isAvailable()) {
      saveFallbackSnapshot(snapshot);
    }
  },

  async setActivePeriod(periodKey: string): Promise<void> {
    if (!dbService.isAvailable()) return;
    await dbService.run('UPDATE periods SET is_active = 0');
    await dbService.run('UPDATE periods SET is_active = 1 WHERE month_key = ?', [periodKey]);
  },

  async insertPeriod(period: Period): Promise<void> {
    if (!dbService.isAvailable()) return;
    if (period.isActive) {
      await dbService.run('UPDATE periods SET is_active = 0');
    }
    await dbService.run(
      'INSERT OR REPLACE INTO periods (month_key, label, start_date, end_date, is_active) VALUES (?, ?, ?, ?, ?)',
      [period.key, period.label, period.startDate, period.endDate, period.isActive ? 1 : 0],
    );
  },

  async upsertRoomType(rt: RoomType): Promise<void> {
    if (!dbService.isAvailable()) return;
    await dbService.run(
      `INSERT INTO room_types (id, name, price, description, default_items_json) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, price = excluded.price, description = excluded.description, default_items_json = excluded.default_items_json`,
      [rt.id, rt.name, rt.price, rt.desc, JSON.stringify(rt.defaultItems)],
    );
  },

  async upsertRoom(room: Room): Promise<void> {
    if (!dbService.isAvailable()) return;
    await dbService.run(
      `INSERT INTO rooms (id, building, floor, type_id, occupied, sk_signed, sk_signature_b64, sk_signed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         building = excluded.building,
         floor = excluded.floor,
         type_id = excluded.type_id,
         occupied = excluded.occupied,
         sk_signed = excluded.sk_signed,
         sk_signature_b64 = excluded.sk_signature_b64,
         sk_signed_at = excluded.sk_signed_at`,
      [
        room.id,
        room.building,
        room.floor,
        room.typeId,
        room.occupied ? 1 : 0,
        room.skSigned ? 1 : 0,
        room.skSignatureData,
        room.skSignedAt,
      ],
    );

    if (room.occupied && room.resident) {
      await dbService.run(
        `INSERT INTO residents (room_id, name, phone, job, due_day, check_in_date)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(room_id) DO UPDATE SET
           name = excluded.name,
           phone = excluded.phone,
           job = excluded.job,
           due_day = excluded.due_day,
           check_in_date = excluded.check_in_date`,
        [room.id, room.resident.name, room.resident.phone, room.resident.job, room.dueDay, room.resident.checkIn],
      );
    } else {
      await dbService.run('DELETE FROM residents WHERE room_id = ?', [room.id]);
    }
  },

  async upsertContact(roomId: string, contact: ResidentContact): Promise<void> {
    if (!dbService.isAvailable()) return;
    await dbService.run(
      `INSERT OR REPLACE INTO resident_contacts (id, room_id, name, relation, phone) VALUES (?, ?, ?, ?, ?)`,
      [contact.id, roomId, contact.name, contact.relation, contact.phone],
    );
  },

  async deleteContact(contactId: string): Promise<void> {
    if (!dbService.isAvailable()) return;
    await dbService.run('DELETE FROM resident_contacts WHERE id = ?', [contactId]);
  },

  async deleteContactsForRoom(roomId: string): Promise<void> {
    if (!dbService.isAvailable()) return;
    await dbService.run('DELETE FROM resident_contacts WHERE room_id = ?', [roomId]);
  },

  async upsertInventoryItem(roomId: string, item: RoomInventoryItem): Promise<void> {
    if (!dbService.isAvailable()) return;
    await dbService.run(
      `INSERT INTO room_inventory (id, room_id, item_name, qty, condition) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET item_name = excluded.item_name, qty = excluded.qty, condition = excluded.condition`,
      [item.id, roomId, item.name, item.qty, item.condition],
    );
  },

  async deleteInventoryItem(itemId: string): Promise<void> {
    if (!dbService.isAvailable()) return;
    await dbService.run('DELETE FROM room_inventory WHERE id = ?', [itemId]);
  },

  async upsertTransaction(tx: RentTransaction): Promise<void> {
    if (!dbService.isAvailable()) return;
    await dbService.run(
      `INSERT INTO rent_transactions (id, month_key, room_id, resident_name, amount, status, method, paid_date, proof_image_b64)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         resident_name = excluded.resident_name,
         amount = excluded.amount,
         status = excluded.status,
         method = excluded.method,
         paid_date = excluded.paid_date,
         proof_image_b64 = excluded.proof_image_b64`,
      [tx.id, tx.monthKey, tx.roomId, tx.residentName, tx.amount, tx.status, tx.method, tx.date, tx.proof],
    );
  },

  async deleteTransaction(txId: string): Promise<void> {
    if (!dbService.isAvailable()) return;
    await dbService.run('DELETE FROM rent_transactions WHERE id = ?', [txId]);
  },

  async replaceAgreementClauses(clauses: string[]): Promise<void> {
    if (!dbService.isAvailable()) return;
    await dbService.run('DELETE FROM agreement_clauses');
    for (let i = 0; i < clauses.length; i++) {
      await dbService.run('INSERT INTO agreement_clauses (sort_order, clause_text) VALUES (?, ?)', [i + 1, clauses[i]]);
    }
  },

  async restoreAll(snapshot: KosanSnapshot): Promise<void> {
    if (!dbService.isAvailable()) {
      saveFallbackSnapshot(snapshot);
      return;
    }

    await dbService.run('DELETE FROM rent_transactions');
    await dbService.run('DELETE FROM room_inventory');
    await dbService.run('DELETE FROM resident_contacts');
    await dbService.run('DELETE FROM residents');
    await dbService.run('DELETE FROM rooms');
    await dbService.run('DELETE FROM room_types');
    await dbService.run('DELETE FROM periods');
    await dbService.run('DELETE FROM agreement_clauses');

    for (const p of snapshot.periods) {
      await dbService.run(
        'INSERT OR REPLACE INTO periods (month_key, label, start_date, end_date, is_active) VALUES (?, ?, ?, ?, ?)',
        [p.key, p.label, p.startDate, p.endDate, p.key === snapshot.activePeriodKey ? 1 : 0],
      );
    }

    for (const rt of snapshot.roomTypes) {
      await dbService.run(
        'INSERT OR REPLACE INTO room_types (id, name, price, description, default_items_json) VALUES (?, ?, ?, ?, ?)',
        [rt.id, rt.name, rt.price, rt.desc, JSON.stringify(rt.defaultItems)],
      );
    }

    for (const r of snapshot.rooms) {
      await dbService.run(
        `INSERT OR REPLACE INTO rooms (id, building, floor, type_id, occupied, sk_signed, sk_signature_b64, sk_signed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [r.id, r.building, r.floor, r.typeId, r.occupied ? 1 : 0, r.skSigned ? 1 : 0, r.skSignatureData, r.skSignedAt],
      );

      if (r.occupied && r.resident) {
        await dbService.run(
          `INSERT OR REPLACE INTO residents (room_id, name, phone, job, due_day, check_in_date)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [r.id, r.resident.name, r.resident.phone, r.resident.job, r.dueDay, r.resident.checkIn],
        );
      }

      for (const c of r.contacts) {
        await dbService.run(
          'INSERT OR REPLACE INTO resident_contacts (id, room_id, name, relation, phone) VALUES (?, ?, ?, ?, ?)',
          [c.id, r.id, c.name, c.relation, c.phone],
        );
      }

      for (const inv of r.inventory) {
        await dbService.run(
          'INSERT OR REPLACE INTO room_inventory (id, room_id, item_name, qty, condition) VALUES (?, ?, ?, ?, ?)',
          [inv.id, r.id, inv.name, inv.qty, inv.condition],
        );
      }
    }

    for (const tx of snapshot.transactions) {
      await dbService.run(
        `INSERT OR REPLACE INTO rent_transactions (id, month_key, room_id, resident_name, amount, status, method, paid_date, proof_image_b64)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [tx.id, tx.monthKey, tx.roomId, tx.residentName, tx.amount, tx.status, tx.method, tx.date, tx.proof],
      );
    }

    for (let i = 0; i < snapshot.skClauses.length; i++) {
      await dbService.run('INSERT INTO agreement_clauses (sort_order, clause_text) VALUES (?, ?)', [
        i + 1,
        snapshot.skClauses[i],
      ]);
    }
  },
};
