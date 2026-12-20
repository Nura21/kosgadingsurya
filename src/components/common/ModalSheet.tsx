import { ArrowLeft, X } from 'lucide-react';
import React from 'react';

interface ModalSheetProps {
  title: string;
  subtitle?: string;
  subtitleClassName?: string;
  onClose: () => void;
  onBack?: () => void;
  children: React.ReactNode;
}

export const ModalSheet: React.FC<ModalSheetProps> = ({
  title,
  subtitle,
  subtitleClassName = 'text-slate-500',
  onClose,
  onBack,
  children,
}) => (
  <div className="fixed inset-0 z-50 flex justify-center items-end">
    <div className="w-full max-w-[430px] h-full relative flex items-end justify-center bg-slate-950/55 backdrop-blur-[2px]">
      <div onClick={onClose} className="absolute inset-0" />
      <div className="relative z-10 w-full max-h-[90%] bg-white dark:bg-slate-900 rounded-t-[28px] shadow-2xl flex flex-col overflow-hidden anim-sheet">
        <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mt-2.5 mb-1 shrink-0" />
        <div className="px-5 pt-2 pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Kembali"
                className="w-8 h-8 -ml-1 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="min-w-0">
              {subtitle && <div className={`text-[11.5px] font-bold truncate ${subtitleClassName}`}>{subtitle}</div>}
              <h2 className="font-display text-[17px] font-extrabold text-slate-900 dark:text-white truncate">
                {title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  </div>
);
