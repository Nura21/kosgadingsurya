import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

import type { KosanSnapshot } from '@/db/repositories/kosanRepository';
import type { LaundrySnapshot } from '@/db/repositories/laundryRepository';
import type { PaymentConfig } from '@/types/models';
import { getTodayIso } from '@/utils/formatters';

export interface AppBackupPayload {
  app: 'kosan-gading-surya';
  schemaVersion: 1;
  exportedAt: string;
  kosan: KosanSnapshot & {
    paymentConfig: PaymentConfig;
  };
  laundry: LaundrySnapshot & {
    paymentConfig: PaymentConfig;
  };
}

export function createBackupPayload(
  kosanData: KosanSnapshot & { paymentConfig: PaymentConfig },
  laundryData: LaundrySnapshot & { paymentConfig: PaymentConfig },
): AppBackupPayload {
  return {
    app: 'kosan-gading-surya',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    kosan: kosanData,
    laundry: laundryData,
  };
}

export async function exportBackupToFile(payload: AppBackupPayload): Promise<string> {
  const fileName = `KosanGadingSurya_Backup_${getTodayIso()}.json`;
  const jsonText = JSON.stringify(payload, null, 2);

  if (Capacitor.isNativePlatform()) {
    const saved = await Filesystem.writeFile({
      path: fileName,
      data: jsonText,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({
      title: 'Backup Kosan Gading Surya',
      text: `Backup data Kosan & Laundry (${getTodayIso()})`,
      url: saved.uri,
      dialogTitle: 'Simpan / Bagikan File Backup JSON',
    });
    return fileName;
  }

  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return fileName;
}

export function parseAndValidateBackup(rawText: string): AppBackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File bukan format JSON yang valid.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Struktur file backup tidak valid.');
  }

  const obj = parsed as Partial<AppBackupPayload>;
  if (obj.app !== 'kosan-gading-surya' || obj.schemaVersion !== 1) {
    throw new Error('File ini bukan backup resmi Kosan Gading Surya.');
  }

  if (
    !obj.kosan ||
    !Array.isArray(obj.kosan.periods) ||
    !Array.isArray(obj.kosan.roomTypes) ||
    !Array.isArray(obj.kosan.rooms) ||
    !Array.isArray(obj.kosan.transactions) ||
    !Array.isArray(obj.kosan.skClauses) ||
    !obj.kosan.paymentConfig
  ) {
    throw new Error('Data Kosan pada file backup tidak lengkap.');
  }

  if (
    !obj.laundry ||
    !Array.isArray(obj.laundry.varsKiloan) ||
    !Array.isArray(obj.laundry.varsSatuan) ||
    !Array.isArray(obj.laundry.satuanItems) ||
    !Array.isArray(obj.laundry.orders) ||
    !obj.laundry.paymentConfig
  ) {
    throw new Error('Data Laundry pada file backup tidak lengkap.');
  }

  return obj as AppBackupPayload;
}
