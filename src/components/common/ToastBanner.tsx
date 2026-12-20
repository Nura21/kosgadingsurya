import React from 'react';

import { useUI } from '@/context/UIContext';

export const ToastBanner: React.FC = () => {
  const { toast, dismissToast } = useUI();
  if (!toast) return null;

  return (
    <div className="fixed inset-x-0 bottom-24 z-[60] pointer-events-none flex justify-center px-3">
      <div className="pointer-events-auto anim-fade-up flex items-center justify-between gap-3 bg-slate-900 dark:bg-slate-800 text-white text-[13px] font-semibold px-4 py-3 rounded-2xl shadow-xl border border-white/15 w-full max-w-[350px]">
        <span className="leading-snug">{toast.message}</span>
        {toast.onUndo && (
          <button
            type="button"
            onClick={() => {
              const fn = toast.onUndo;
              dismissToast();
              fn?.();
            }}
            className="shrink-0 text-amber-300 font-extrabold text-[13px] px-3 py-1 rounded-xl bg-white/12 cursor-pointer"
          >
            Batal
          </button>
        )}
      </div>
    </div>
  );
};
