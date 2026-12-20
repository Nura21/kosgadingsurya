import { Moon, Sun } from 'lucide-react';
import React from 'react';

interface ThemeToggleButtonProps {
  isDark: boolean;
  onToggle: () => void;
}

export const ThemeToggleButton: React.FC<ThemeToggleButtonProps> = ({ isDark, onToggle }) => (
  <button
    type="button"
    onClick={onToggle}
    aria-label="Ganti Mode Gelap"
    className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 flex items-center justify-center shadow-xs active:scale-90 transition shrink-0 cursor-pointer"
  >
    {isDark ? (
      <Moon className="w-[18px] h-[18px] text-sky-300" />
    ) : (
      <Sun className="w-[18px] h-[18px] text-amber-500" />
    )}
  </button>
);
