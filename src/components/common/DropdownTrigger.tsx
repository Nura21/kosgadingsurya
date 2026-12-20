import { ChevronDown } from 'lucide-react';
import React from 'react';

interface DropdownTriggerProps {
  label: string;
  value: string;
  icon: React.ReactNode;
  active?: boolean;
  onClick: () => void;
}

export const DropdownTrigger: React.FC<DropdownTriggerProps> = ({ label, value, icon, active = false, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border text-left transition active:scale-[0.98] cursor-pointer ${
      active
        ? 'bg-sky-50/90 dark:bg-sky-950/50 border-sky-300 dark:border-sky-700'
        : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-slate-300'
    } shadow-[0_1px_3px_rgba(15,23,42,0.03)]`}
  >
    <div className="flex items-center gap-2.5 min-w-0">
      <div
        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
          active ? 'bg-sky-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
        }`}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <div
          className={`text-[10.5px] font-bold uppercase tracking-wider leading-none ${
            active ? 'text-sky-700 dark:text-sky-300' : 'text-slate-400'
          }`}
        >
          {label}
        </div>
        <div className="text-[13px] font-extrabold text-slate-900 dark:text-white truncate mt-1 leading-tight">
          {value}
        </div>
      </div>
    </div>
    <ChevronDown className={`w-4 h-4 shrink-0 ${active ? 'text-sky-600' : 'text-slate-400'}`} />
  </button>
);
