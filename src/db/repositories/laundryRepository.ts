import { dbService } from '../database';
import { SEED_LAUNDRY_ORDERS, SEED_LAUNDRY_SATUAN, SEED_LAUNDRY_VARS } from '../seed';

import type {
  LaundryCategory,
  LaundryOrder,
  LaundryOrderItem,
  LaundrySatuanItem,
  LaundryServiceVar,
  PaymentMethod,
  PaymentStatus,
} from '@/types/models';

const STORAGE_LAUNDRY_KEY = 'kgs_fallback_laundry_v1';

export interface LaundrySnapshot {
  varsKiloan: LaundryServiceVar[];
  varsSatuan: LaundryServiceVar[];
  satuanItems: LaundrySatuanItem[];
  orders: LaundryOrder[];
}

function getDefaultSnapshot(): LaundrySnapshot {
  return {
    varsKiloan: SEED_LAUNDRY_VARS.filter((v) => v.category === 'kiloan').map((v) => ({ ...v })),
    varsSatuan: SEED_LAUNDRY_VARS.filter((v) => v.category === 'satuan').map((v) => ({ ...v })),
    satuanItems: SEED_LAUNDRY_SATUAN.map((s) => ({ ...s })),
    orders: SEED_LAUNDRY_ORDERS.map((o) => ({ ...o, items: [...o.items] })),
  };
}

function loadFallbackSnapshot(): LaundrySnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_LAUNDRY_KEY);
    if (raw) return JSON.parse(raw) as LaundrySnapshot;
  } catch {
    // Ignore parse errors
  }
  return getDefaultSnapshot();
}

function saveFallbackSnapshot(snapshot: LaundrySnapshot): void {
  try {
    localStorage.setItem(STORAGE_LAUNDRY_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota errors
  }
}

export const laundryRepository = {
  async loadAll(): Promise<LaundrySnapshot> {
    if (!dbService.isAvailable()) {
      return loadFallbackSnapshot();
    }

    const varRows = await dbService.query<{
      id: string;
      category: LaundryCategory;
      name: string;
      price: number;
      unit: string;
    }>('SELECT id, category, name, price, unit FROM laundry_service_vars');

    const satuanRows = await dbService.query<{
      id: string;
      name: string;
      price: number;
      unit: string;
    }>('SELECT id, name, price, unit FROM laundry_satuan_items');

    const orderRows = await dbService.query<{
      id: string;
      room_id: string;
      resident_name: string;
      total: number;
      status: PaymentStatus;
      pay_method: PaymentMethod | null;
      paid_date: string | null;
      proof_image_b64: string | null;
      order_month: string;
      order_year: string;
      created_at: string;
    }>(
      'SELECT id, room_id, resident_name, total, status, pay_method, paid_date, proof_image_b64, order_month, order_year, created_at FROM laundry_orders ORDER BY created_at DESC',
    );

    const itemRows = await dbService.query<{
      id: string;
      order_id: string;
      item_type: LaundryCategory;
      description: string;
      qty: number;
      unit: string;
      subtotal: number;
    }>('SELECT id, order_id, item_type, description, qty, unit, subtotal FROM laundry_order_items');

    const orders: LaundryOrder[] = orderRows.map((o) => {
      const items: LaundryOrderItem[] = itemRows
        .filter((it) => it.order_id === o.id)
        .map((it) => ({
          id: it.id,
          type: it.item_type,
          desc: it.description,
          qty: it.qty,
          unit: it.unit,
          subtotal: it.subtotal,
        }));
      return {
        id: o.id,
        roomId: o.room_id,
        residentName: o.resident_name,
        items,
        total: o.total,
        status: o.status,
        payMethod: o.pay_method,
        paidDate: o.paid_date,
        proof: o.proof_image_b64,
        month: o.order_month,
        year: o.order_year,
        createdAt: o.created_at,
      };
    });

    const allVars = varRows.length > 0 ? varRows : SEED_LAUNDRY_VARS;
    return {
      varsKiloan: allVars.filter((v) => v.category === 'kiloan'),
      varsSatuan: allVars.filter((v) => v.category === 'satuan'),
      satuanItems: satuanRows.length > 0 ? satuanRows : SEED_LAUNDRY_SATUAN,
      orders,
    };
  },

  syncFallback(snapshot: LaundrySnapshot): void {
    if (!dbService.isAvailable()) {
      saveFallbackSnapshot(snapshot);
    }
  },

  async upsertServiceVar(v: LaundryServiceVar): Promise<void> {
    if (!dbService.isAvailable()) return;
    await dbService.run(
      `INSERT INTO laundry_service_vars (id, category, name, price, unit) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, price = excluded.price, unit = excluded.unit`,
      [v.id, v.category, v.name, v.price, v.unit],
    );
  },

  async deleteServiceVar(id: string): Promise<void> {
    if (!dbService.isAvailable()) return;
    await dbService.run('DELETE FROM laundry_service_vars WHERE id = ?', [id]);
  },

  async upsertSatuanItem(item: LaundrySatuanItem): Promise<void> {
    if (!dbService.isAvailable()) return;
    await dbService.run(
      `INSERT INTO laundry_satuan_items (id, name, price, unit) VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, price = excluded.price, unit = excluded.unit`,
      [item.id, item.name, item.price, item.unit],
    );
  },

  async deleteSatuanItem(id: string): Promise<void> {
    if (!dbService.isAvailable()) return;
    await dbService.run('DELETE FROM laundry_satuan_items WHERE id = ?', [id]);
  },

  async insertOrder(order: LaundryOrder): Promise<void> {
    if (!dbService.isAvailable()) return;
    await dbService.run(
      `INSERT INTO laundry_orders (id, room_id, resident_name, total, status, pay_method, paid_date, proof_image_b64, order_month, order_year, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        order.id,
        order.roomId,
        order.residentName,
        order.total,
        order.status,
        order.payMethod,
        order.paidDate,
        order.proof,
        order.month,
        order.year,
        order.createdAt,
      ],
    );
    for (const item of order.items) {
      await dbService.run(
        `INSERT INTO laundry_order_items (id, order_id, item_type, description, qty, unit, subtotal)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [item.id, order.id, item.type, item.desc, item.qty, item.unit, item.subtotal],
      );
    }
  },

  async updateOrderPayment(order: LaundryOrder): Promise<void> {
    if (!dbService.isAvailable()) return;
    await dbService.run(
      `UPDATE laundry_orders SET status = ?, pay_method = ?, paid_date = ?, proof_image_b64 = ? WHERE id = ?`,
      [order.status, order.payMethod, order.paidDate, order.proof, order.id],
    );
  },

  async restoreAll(snapshot: LaundrySnapshot): Promise<void> {
    if (!dbService.isAvailable()) {
      saveFallbackSnapshot(snapshot);
      return;
    }

    await dbService.run('DELETE FROM laundry_order_items');
    await dbService.run('DELETE FROM laundry_orders');
    await dbService.run('DELETE FROM laundry_service_vars');
    await dbService.run('DELETE FROM laundry_satuan_items');

    for (const v of [...snapshot.varsKiloan, ...snapshot.varsSatuan]) {
      await dbService.run(
        'INSERT OR REPLACE INTO laundry_service_vars (id, category, name, price, unit) VALUES (?, ?, ?, ?, ?)',
        [v.id, v.category, v.name, v.price, v.unit],
      );
    }

    for (const s of snapshot.satuanItems) {
      await dbService.run('INSERT OR REPLACE INTO laundry_satuan_items (id, name, price, unit) VALUES (?, ?, ?, ?)', [
        s.id,
        s.name,
        s.price,
        s.unit,
      ]);
    }

    for (const o of snapshot.orders) {
      await dbService.run(
        `INSERT OR REPLACE INTO laundry_orders (id, room_id, resident_name, total, status, pay_method, paid_date, proof_image_b64, order_month, order_year, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          o.id,
          o.roomId,
          o.residentName,
          o.total,
          o.status,
          o.payMethod,
          o.paidDate,
          o.proof,
          o.month,
          o.year,
          o.createdAt,
        ],
      );
      for (const item of o.items) {
        await dbService.run(
          `INSERT OR REPLACE INTO laundry_order_items (id, order_id, item_type, description, qty, unit, subtotal)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [item.id, o.id, item.type, item.desc, item.qty, item.unit, item.subtotal],
        );
      }
    }
  },
};
