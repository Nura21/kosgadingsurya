import { ArrowUpRight, ChevronRight, DatabaseBackup, LogOut, QrCode, SlidersHorizontal } from 'lucide-react';
import React from 'react';

import { ThemeToggleButton } from '@/components/common/ThemeToggleButton';
import { useLaundry } from '@/context/LaundryContext';

interface LaundryPengaturanTabProps {
  onOpenVars: () => void;
  onOpenPaymentConfig: () => void;
  onOpenBackupRestore: () => void;
  onLogout: () => void;
}

export const LaundryPengaturanTab: React.FC<LaundryPengaturanTabProps> = ({
  onOpenVars,
  onOpenPaymentConfig,
  onOpenBackupRestore,
  onLogout,
}) => {
  const { darkMode, toggleDarkMode, paymentConfig } = useLaundry();
  const lpcSub =
    paymentConfig.bankName && paymentConfig.accountNumber
      ? `${paymentConfig.bankName} ${paymentConfig.accountNumber}`
      : `QRIS • ${paymentConfig.accountHolder}`;

  return (
    <div>
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <h1 className="font-display text-[21px] font-extrabold text-slate-900 dark:text-white">Pengaturan</h1>
        <ThemeToggleButton isDark={darkMode} onToggle={toggleDarkMode} />
      </div>

      <div className="rounded-[24px] bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-xs">
        <button
          type="button"
          onClick={onOpenVars}
          className="w-full px-4 py-4 flex items-center justify-between text-left cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[14.5px] font-bold text-slate-900 dark:text-white">Layanan &amp; Tarif</div>
              <div className="text-[12px] text-slate-500 truncate">Kiloan, Satuan &amp; Jenis Barang</div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={onOpenPaymentConfig}
          className="w-full px-4 py-4 flex items-center justify-between text-left cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[14.5px] font-bold text-slate-900 dark:text-white">Rekening &amp; QRIS</div>
              <div className="text-[12px] text-slate-500">{lpcSub}</div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={onOpenBackupRestore}
          className="w-full px-4 py-4 flex items-center justify-between text-left cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 flex items-center justify-center">
              <DatabaseBackup className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[14.5px] font-bold text-slate-900 dark:text-white">Backup &amp; Restore</div>
              <div className="text-[12px] text-slate-500">Cadangkan &amp; pulihkan data JSON</div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-400" />
        </button>
      </div>

      <button
        type="button"
        onClick={onLogout}
        className="mt-4 w-full py-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-600 font-extrabold text-[14px] flex items-center justify-center gap-2 cursor-pointer"
      >
        <LogOut className="w-4 h-4" /> Keluar
      </button>

      <div className="mt-6 text-center text-[11.5px] text-slate-400">
        Created by{' '}
        <a
          href="https://id.linkedin.com/in/muhammad-irfansyahfalah"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 font-extrabold text-sky-600 dark:text-sky-400 hover:underline"
        >
          Nura <ArrowUpRight className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
};
