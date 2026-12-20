import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from '@capacitor-community/sqlite';

import schemaSql from './schema.sql?raw';
import {
  SEED_LAUNDRY_SATUAN,
  SEED_LAUNDRY_VARS,
  SEED_PAYMENT_CONFIGS,
  SEED_PERIODS,
  SEED_ROOM_TYPES,
  SEED_ROOMS,
  SEED_SK_CLAUSES,
  SEED_TRANSACTIONS,
} from './seed';

const DB_NAME = 'kgs_db';
const DB_VERSION = 1;

export interface SqlQueryResult<T = Record<string, unknown>> {
  values: T[];
}

class DatabaseService {
  private sqlite: SQLiteConnection | null = null;
  private db: SQLiteDBConnection | null = null;
  private initialized = false;
  private initPromise: Promise<boolean> | null = null;
  private isWeb = false;
  private available = false;

  public isAvailable(): boolean {
    return this.available;
  }

  public async init(): Promise<boolean> {
    if (this.initialized) return this.available;
    if (this.initPromise) return this.initPromise;

    this.initPromise = this.doInit();
    return this.initPromise;
  }

  private async doInit(): Promise<boolean> {
    try {
      const platform = Capacitor.getPlatform();
      this.isWeb = platform === 'web';

      if (this.isWeb) {
        if (
          typeof window === 'undefined' ||
          typeof customElements === 'undefined' ||
          typeof indexedDB === 'undefined'
        ) {
          this.initialized = true;
          this.available = false;
          return false;
        }
        const { defineCustomElements } = await import('jeep-sqlite/loader');
        defineCustomElements(window);

        if (!document.querySelector('jeep-sqlite')) {
          const jeepEl = document.createElement('jeep-sqlite');
          jeepEl.setAttribute('autoSave', 'true');
          jeepEl.setAttribute('wasmPath', `${import.meta.env.BASE_URL}assets`);
          document.body.appendChild(jeepEl);
        }
        await customElements.whenDefined('jeep-sqlite');
      }

      this.sqlite = new SQLiteConnection(CapacitorSQLite);

      if (this.isWeb) {
        await this.sqlite.initWebStore();
      }

      const retCC = (await this.sqlite.checkConnectionsConsistency()).result;
      const isConn = (await this.sqlite.isConnection(DB_NAME, false)).result;

      if (retCC && isConn) {
        this.db = await this.sqlite.retrieveConnection(DB_NAME, false);
      } else {
        this.db = await this.sqlite.createConnection(DB_NAME, false, 'no-encryption', DB_VERSION, false);
      }

      await this.db.open();
      await this.db.execute(schemaSql);
      await this.seedIfEmpty();
      await this.persistWeb();

      this.available = true;
      this.initialized = true;
      return true;
    } catch (err) {
      console.warn('[DatabaseService] SQLite unavailable in current environment, using fallback persistence:', err);
      this.available = false;
      this.initialized = true;
      return false;
    }
  }

  private async persistWeb(): Promise<void> {
    if (this.isWeb && this.sqlite) {
      try {
        await this.sqlite.saveToStore(DB_NAME);
      } catch {
        // Ignore transient store save errors
      }
    }
  }

  public async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    if (!this.available || !this.db) return [];
    const res = (await this.db.query(sql, params)) as SqlQueryResult<T>;
    return res.values ?? [];
  }

  public async run(sql: string, params: unknown[] = []): Promise<void> {
    if (!this.available || !this.db) return;
    await this.db.run(sql, params);
    await this.persistWeb();
  }

  public async execute(sql: string): Promise<void> {
    if (!this.available || !this.db) return;
    await this.db.execute(sql);
    await this.persistWeb();
  }

  private async seedIfEmpty(): Promise<void> {
    if (!this.db) return;

    const existingPeriods = (await this.db.query('SELECT COUNT(*) as cnt FROM periods')).values as { cnt: number }[];
    if ((existingPeriods?.[0]?.cnt ?? 0) > 0) return;

    // Seed app_settings
    await this.db.run('INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)', [
      'active_period_key',
      '2026-12',
    ]);

    // Seed payment_configs with default clean QRIS
    for (const cfg of Object.values(SEED_PAYMENT_CONFIGS)) {
      await this.db.run(
        `INSERT OR REPLACE INTO payment_configs (module, bank_name, account_number, account_holder, qris_image_b64)
         VALUES (?, ?, ?, ?, ?)`,
        [cfg.module, cfg.bankName, cfg.accountNumber, cfg.accountHolder, cfg.qrisImage],
      );
    }

    // Seed periods
    for (const p of SEED_PERIODS) {
      await this.db.run(
        `INSERT OR IGNORE INTO periods (month_key, label, start_date, end_date, is_active)
         VALUES (?, ?, ?, ?, ?)`,
        [p.key, p.label, p.startDate, p.endDate, p.isActive ? 1 : 0],
      );
    }

    // Seed room_types
    for (const rt of SEED_ROOM_TYPES) {
      await this.db.run(
        `INSERT OR IGNORE INTO room_types (id, name, price, description, default_items_json)
         VALUES (?, ?, ?, ?, ?)`,
        [rt.id, rt.name, rt.price, rt.desc, JSON.stringify(rt.defaultItems)],
      );
    }

    // Seed rooms, residents, contacts, inventory
    for (const r of SEED_ROOMS) {
      await this.db.run(
        `INSERT OR IGNORE INTO rooms (id, building, floor, type_id, occupied, sk_signed, sk_signature_b64, sk_signed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [r.id, r.building, r.floor, r.typeId, r.occupied ? 1 : 0, r.skSigned ? 1 : 0, r.skSignatureData, r.skSignedAt],
      );

      if (r.occupied && r.resident) {
        await this.db.run(
          `INSERT OR IGNORE INTO residents (room_id, name, phone, job, due_day, check_in_date)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [r.id, r.resident.name, r.resident.phone, r.resident.job, r.dueDay, r.resident.checkIn],
        );
      }

      for (const c of r.contacts) {
        await this.db.run(
          `INSERT OR IGNORE INTO resident_contacts (id, room_id, name, relation, phone)
           VALUES (?, ?, ?, ?, ?)`,
          [c.id, r.id, c.name, c.relation, c.phone],
        );
      }

      for (const inv of r.inventory) {
        await this.db.run(
          `INSERT OR IGNORE INTO room_inventory (id, room_id, item_name, qty, condition)
           VALUES (?, ?, ?, ?, ?)`,
          [inv.id, r.id, inv.name, inv.qty, inv.condition],
        );
      }
    }

    // Seed rent_transactions
    for (const tx of SEED_TRANSACTIONS) {
      await this.db.run(
        `INSERT OR IGNORE INTO rent_transactions (id, month_key, room_id, resident_name, amount, status, method, paid_date, proof_image_b64)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [tx.id, tx.monthKey, tx.roomId, tx.residentName, tx.amount, tx.status, tx.method, tx.date, tx.proof],
      );
    }

    // Seed agreement_clauses
    for (let i = 0; i < SEED_SK_CLAUSES.length; i++) {
      await this.db.run('INSERT INTO agreement_clauses (sort_order, clause_text) VALUES (?, ?)', [
        i + 1,
        SEED_SK_CLAUSES[i],
      ]);
    }

    // Seed laundry service vars & satuan items
    for (const v of SEED_LAUNDRY_VARS) {
      await this.db.run(
        `INSERT OR IGNORE INTO laundry_service_vars (id, category, name, price, unit)
         VALUES (?, ?, ?, ?, ?)`,
        [v.id, v.category, v.name, v.price, v.unit],
      );
    }
    for (const s of SEED_LAUNDRY_SATUAN) {
      await this.db.run(
        `INSERT OR IGNORE INTO laundry_satuan_items (id, name, price, unit)
         VALUES (?, ?, ?, ?)`,
        [s.id, s.name, s.price, s.unit],
      );
    }
  }
}

export const dbService = new DatabaseService();
