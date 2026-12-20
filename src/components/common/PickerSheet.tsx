import { Check, X } from 'lucide-react';
import React from 'react';

import { useUI } from '@/context/UIContext';

export const PickerSheet: React.FC = () => {
  const { pickerBox, closePicker } = useUI();
  if (!pickerBox) return null;

  return (
    <div className="fixed inset-0 z-[53] flex justify-center items-end">
      <div className="w-full max-w-[430px] h-full relative flex items-end justify-center bg-slate-950/50 backdrop-blur-[2px]">
        <div onClick={closePicker} className="absolute inset-0" />
        <div className="relative z-10 w-full max-h-[75%] bg-white dark:bg-slate-900 rounded-t-[28px] shadow-2xl flex flex-col overflow-hidden anim-fade-up">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mt-2.5 mb-1 shrink-0" />
          <div className="px-5 pt-2 pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
            <h3 className="font-display text-[16.5px] font-extrabold text-slate-900 dark:text-white">
              {pickerBox.title}
            </h3>
            <button
              type="button"
              onClick={closePicker}
              aria-label="Tutup"
              className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-3.5 overflow-y-auto no-scrollbar space-y-2">
            {pickerBox.options.map((opt) => {
              const isSel = opt.value === pickerBox.selectedValue;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    const cb = pickerBox.onSelect;
                    closePicker();
                    cb(opt.value);
                  }}
                  className={`w-full px-4 py-3.5 rounded-2xl border-2 flex items-center justify-between gap-3 text-left transition active:scale-[0.985] cursor-pointer ${
                    isSel
                      ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/40'
                      : 'border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {opt.dot && <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${opt.dot}`} />}
                    <div className="min-w-0">
                      <div className="text-[14px] font-extrabold text-slate-900 dark:text-white truncate">
                        {opt.label}
                      </div>
                      {opt.sub && (
                        <div className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {opt.sub}
                        </div>
                      )}
                    </div>
                  </div>
                  <div
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      isSel ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {isSel && <Check className="w-3.5 h-3.5" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
