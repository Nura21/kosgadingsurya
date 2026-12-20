import { dbService } from '../database';
import { DEFAULT_QRIS_IMAGE, SEED_PAYMENT_CONFIGS } from '../seed';

import type { AppModule, PaymentConfig } from '@/types/models';

const STORAGE_SETTINGS_KEY = 'kgs_fallback_settings';
const STORAGE_PAYMENT_KEY = 'kgs_fallback_payment_configs';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export const settingsRepository = {
  async getSetting(key: string, fallback: string): Promise<string> {
    if (dbService.isAvailable()) {
      const rows = await dbService.query<{ value: string }>('SELECT value FROM app_settings WHERE key = ?', [key]);
      if (rows.length > 0) return rows[0].value;
      return fallback;
    }
    const map = readJson<Record<string, string>>(STORAGE_SETTINGS_KEY, {});
    return map[key] ?? fallback;
  },

  async setSetting(key: string, value: string): Promise<void> {
    if (dbService.isAvailable()) {
      await dbService.run(
        `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
        [key, value],
      );
      return;
    }
    const map = readJson<Record<string, string>>(STORAGE_SETTINGS_KEY, {});
    map[key] = value;
    writeJson(STORAGE_SETTINGS_KEY, map);
  },

  async getPaymentConfig(module: AppModule): Promise<PaymentConfig> {
    if (dbService.isAvailable()) {
      const rows = await dbService.query<{
        module: AppModule;
        bank_name: string;
        account_number: string;
        account_holder: string;
        qris_image_b64: string | null;
      }>(
        'SELECT module, bank_name, account_number, account_holder, qris_image_b64 FROM payment_configs WHERE module = ?',
        [module],
      );

      if (rows.length > 0) {
        const row = rows[0];
        return {
          module: row.module,
          bankName: row.bank_name ?? '',
          accountNumber: row.account_number ?? '',
          accountHolder: row.account_holder,
          qrisImage: row.qris_image_b64 ?? DEFAULT_QRIS_IMAGE,
        };
      }
    }

    const stored = readJson<Partial<Record<AppModule, PaymentConfig>>>(STORAGE_PAYMENT_KEY, {});
    return stored[module] ?? { ...SEED_PAYMENT_CONFIGS[module] };
  },

  async savePaymentConfig(config: PaymentConfig): Promise<void> {
    if (dbService.isAvailable()) {
      await dbService.run(
        `INSERT INTO payment_configs (module, bank_name, account_number, account_holder, qris_image_b64, updated_at)
         VALUES (?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(module) DO UPDATE SET
           bank_name = excluded.bank_name,
           account_number = excluded.account_number,
           account_holder = excluded.account_holder,
           qris_image_b64 = excluded.qris_image_b64,
           updated_at = datetime('now')`,
        [config.module, config.bankName, config.accountNumber, config.accountHolder, config.qrisImage],
      );
      return;
    }

    const stored = readJson<Partial<Record<AppModule, PaymentConfig>>>(STORAGE_PAYMENT_KEY, {});
    stored[config.module] = config;
    writeJson(STORAGE_PAYMENT_KEY, stored);
  },
};
