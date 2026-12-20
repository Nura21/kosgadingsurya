import {
  ArrowUpRight,
  CalendarRange,
  ChevronRight,
  DatabaseBackup,
  FileSignature,
  LogOut,
  PlusSquare,
  QrCode,
  Tags,
} from 'lucide-react';
import React from 'react';

import { ThemeToggleButton } from '@/components/common/ThemeToggleButton';
import { useKosan } from '@/context/KosanContext';
import { formatIsoDate } from '@/utils/formatters';

interface PengaturanTabProps {
  onOpenPeriods: () => void;
  onOpenAddRoom: () => void;
  onOpenRoomTypes: () => void;
  onOpenPaymentConfig: () => void;
  onOpenSkTemplate: () => void;
  onOpenBackupRestore: () => void;
  onLogout: () => void;
}

export const PengaturanTab: React.FC<PengaturanTabProps> = ({
  onOpenPeriods,
  onOpenAddRoom,
  onOpenRoomTypes,
  onOpenPaymentConfig,
  onOpenSkTemplate,
  onOpenBackupRestore,
  onLogout,
}) => {
  const { darkMode, toggleDarkMode, activePeriod, roomTypes, paymentConfig, skClauses } = useKosan();

  return (
    <div>
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <h1 className="font-display text-[21px] font-extrabold text-slate-900 dark:text-white">Pengaturan</h1>
        <ThemeToggleButton isDark={darkMode} onToggle={toggleDarkMode} />
      </div>

      <div className="rounded-[24px] bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-xs">
        <button
          type="button"
          onClick={onOpenPeriods}
          className="w-full px-4 py-4 flex items-center justify-between text-left cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 flex items-center justify-center shrink-0">
              <CalendarRange className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[14.5px] font-bold text-slate-900 dark:text-white">Periode Aktif</div>
              <div className="text-[12px] text-sky-600 dark:text-sky-400 font-bold truncate">{activePeriod.label}</div>
              <div className="text-[11px] text-slate-400">
                {formatIsoDate(activePeriod.startDate)} – {formatIsoDate(activePeriod.endDate)}
              </div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={onOpenAddRoom}
          className="w-full px-4 py-4 flex items-center justify-between text-left cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center">
              <PlusSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[14.5px] font-bold text-slate-900 dark:text-white">Tambah Kamar Baru</div>
              <div className="text-[12px] text-slate-500">Tambah nomor kamar di GS 05 / GS 06</div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={onOpenRoomTypes}
          className="w-full px-4 py-4 flex items-center justify-between text-left cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 flex items-center justify-center">
              <Tags className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[14.5px] font-bold text-slate-900 dark:text-white">Jenis Kamar &amp; Harga</div>
              <div className="text-[12px] text-slate-500">{roomTypes.length} pilihan harga kamar</div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-400" />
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
              <div className="text-[12px] text-slate-500">
                {paymentConfig.bankName && paymentConfig.accountNumber
                  ? `${paymentConfig.bankName} ${paymentConfig.accountNumber}`
                  : `QRIS • ${paymentConfig.accountHolder}`}
              </div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={onOpenSkTemplate}
          className="w-full px-4 py-4 flex items-center justify-between text-left cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
              <FileSignature className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[14.5px] font-bold text-slate-900 dark:text-white">Aturan Surat Perjanjian</div>
              <div className="text-[12px] text-slate-500">{skClauses.length} poin aturan kosan</div>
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
        Kosan Gading Surya • Created by{' '}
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
