import { Database, Download, ShieldCheck, Upload } from 'lucide-react';
import React, { useState } from 'react';

import { ModalSheet } from '@/components/common/ModalSheet';
import { useKosan } from '@/context/KosanContext';
import { useLaundry } from '@/context/LaundryContext';
import { useUI } from '@/context/UIContext';
import { createBackupPayload, exportBackupToFile, parseAndValidateBackup } from '@/services/backupService';

interface BackupRestoreModalProps {
  onClose: () => void;
}

export const BackupRestoreModal: React.FC<BackupRestoreModalProps> = ({ onClose }) => {
  const kosan = useKosan();
  const laundry = useLaundry();
  const { openConfirm, showToast } = useUI();

  const [busy, setBusy] = useState(false);

  const handleExport = async () => {
    setBusy(true);
    try {
      const payload = createBackupPayload(
        {
          periods: kosan.periods,
          activePeriodKey: kosan.activePeriodKey,
          roomTypes: kosan.roomTypes,
          rooms: kosan.rooms,
          transactions: kosan.transactions,
          skClauses: kosan.skClauses,
          paymentConfig: kosan.paymentConfig,
        },
        {
          varsKiloan: laundry.varsKiloan,
          varsSatuan: laundry.varsSatuan,
          satuanItems: laundry.satuanItems,
          orders: laundry.orders,
          paymentConfig: laundry.paymentConfig,
        },
      );
      const fileName = await exportBackupToFile(payload);
      showToast(`Backup ${fileName} berhasil disimpan`);
    } catch {
      showToast('Gagal mengekspor file backup');
    } finally {
      setBusy(false);
    }
  };

  const handleSelectRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const backup = parseAndValidateBackup(text);
      const exportedLabel = backup.exportedAt ? new Date(backup.exportedAt).toLocaleString('id-ID') : '-';

      openConfirm({
        title: 'Pulihkan Data dari Backup?',
        desc: `Backup tanggal ${exportedLabel} (${backup.kosan.rooms.length} kamar, ${backup.kosan.transactions.length} transaksi sewa, ${backup.laundry.orders.length} pesanan laundry) akan menimpa data saat ini.`,
        okLabel: 'Ya, Pulihkan',
        okColor: 'bg-sky-600',
        onOk: () => {
          void (async () => {
            setBusy(true);
            try {
              await kosan.restoreSnapshot(backup.kosan);
              await laundry.restoreSnapshot(backup.laundry);
              onClose();
              showToast('Seluruh data berhasil dipulihkan dari backup');
            } catch {
              showToast('Gagal memulihkan data backup');
            } finally {
              setBusy(false);
            }
          })();
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'File backup tidak valid';
      showToast(msg);
    }
  };

  return (
    <ModalSheet
      title="Backup & Restore"
      subtitle="Cadangkan atau pulihkan seluruh data Kosan & Laundry."
      onClose={onClose}
    >
      <div className="p-4 overflow-y-auto no-scrollbar space-y-4">
        {/* Ringkasan Data Lokal */}
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            <Database className="w-4 h-4" /> Data Tersimpan di Perangkat
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-[12.5px]">
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3">
              <div className="text-[11px] font-bold text-slate-400 uppercase">Kosan</div>
              <div className="font-extrabold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                {kosan.rooms.length} Kamar
              </div>
              <div className="text-[11.5px] text-slate-500 mt-0.5 tabular-nums">
                {kosan.transactions.length} transaksi • {kosan.periods.length} periode
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3">
              <div className="text-[11px] font-bold text-slate-400 uppercase">Laundry</div>
              <div className="font-extrabold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                {laundry.orders.length} Pesanan
              </div>
              <div className="text-[11.5px] text-slate-500 mt-0.5 tabular-nums">
                {laundry.varsKiloan.length + laundry.varsSatuan.length} layanan • {laundry.satuanItems.length} barang
              </div>
            </div>
          </div>
        </div>

        {/* Backup Action */}
        <div className="space-y-1.5">
          <div className="text-[12px] font-extrabold text-slate-600 dark:text-slate-300">Cadangkan Data (Backup)</div>
          <button
            type="button"
            disabled={busy}
            onClick={handleExport}
            className="w-full py-3.5 rounded-2xl bg-slate-900 dark:bg-sky-500 text-white font-extrabold text-[14px] flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition disabled:opacity-60 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Unduh File Backup (.json)
          </button>
          <p className="text-[11.5px] text-slate-500 leading-relaxed px-1">
            Menyimpan seluruh data kamar, penghuni, transaksi, bukti bayar, QRIS, layanan &amp; pesanan laundry ke satu
            file JSON.
          </p>
        </div>

        {/* Restore Action */}
        <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
          <div className="text-[12px] font-extrabold text-slate-600 dark:text-slate-300">Pulihkan Data (Restore)</div>
          <label
            className={`w-full py-4 px-4 rounded-2xl border-2 border-dashed border-sky-300 dark:border-sky-800 bg-sky-50/50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300 text-[13px] font-extrabold text-center flex flex-col items-center justify-center gap-1.5 transition hover:border-sky-500 cursor-pointer ${
              busy ? 'opacity-60 pointer-events-none' : ''
            }`}
          >
            <Upload className="w-5 h-5" />
            <span>Pilih File Backup (.json)</span>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Format valid akan dikonfirmasi sebelum menimpa data
            </span>
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleSelectRestoreFile}
              disabled={busy}
              className="hidden"
            />
          </label>
        </div>

        <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900 px-3.5 py-2.5 flex items-center gap-2.5 text-[11.5px] text-emerald-700 dark:text-emerald-300">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Semua proses backup &amp; restore berjalan 100% offline langsung di perangkat Anda.</span>
        </div>
      </div>
    </ModalSheet>
  );
};
