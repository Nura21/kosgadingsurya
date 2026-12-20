import { Check, PlusCircle } from 'lucide-react';
import React, { useState } from 'react';

import { ModalSheet } from '@/components/common/ModalSheet';
import { useKosan } from '@/context/KosanContext';
import { useUI } from '@/context/UIContext';
import { formatIsoDate } from '@/utils/formatters';

interface PeriodsModalProps {
  onClose: () => void;
}

export const PeriodsModal: React.FC<PeriodsModalProps> = ({ onClose }) => {
  const { periods, activePeriodKey, selectActivePeriod, addNewPeriod } = useKosan();
  const { showToast } = useUI();

  const [mode, setMode] = useState<'list' | 'add'>('list');
  const [label, setLabel] = useState('');
  const [startDate, setStartDate] = useState('2027-02-01');
  const [endDate, setEndDate] = useState('2027-02-28');
  const [activate, setActivate] = useState(true);

  const handleSelect = (key: string) => {
    const found = selectActivePeriod(key);
    onClose();
    if (found) showToast(`Periode aktif: ${found.label}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !startDate || !endDate) return;
    const res = addNewPeriod(label.trim(), startDate, endDate, activate);
    onClose();
    showToast(`${res.label} ditambahkan (${res.generatedCount} tagihan kamar otomatis dibuat)`);
  };

  if (mode === 'add') {
    const nextNum = periods.length + 1;
    return (
      <ModalSheet title="Tambah Periode Baru" onBack={() => setMode('list')} onClose={onClose}>
        <form onSubmit={handleSubmit} className="p-4 space-y-3.5">
          <div>
            <label className="block text-[11.5px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Nama Periode
            </label>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              required
              placeholder={`cth: Periode ${nextNum} — Feb 2027`}
              className="w-full px-3.5 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[13.5px] font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11.5px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Tanggal Mulai
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="w-full px-3 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[12.5px] font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Tanggal Selesai
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
                className="w-full px-3 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[12.5px] font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-[12.5px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={activate}
              onChange={(e) => setActivate(e.target.checked)}
              className="accent-sky-600 w-4 h-4"
            />
            Langsung jadikan periode aktif
          </label>
          <button
            type="submit"
            className="w-full py-3.5 rounded-2xl bg-slate-900 dark:bg-sky-500 text-white font-extrabold text-[14px] shadow-md active:scale-[0.98] transition cursor-pointer"
          >
            Simpan
          </button>
        </form>
      </ModalSheet>
    );
  }

  return (
    <ModalSheet title="Kelola Periode" onClose={onClose}>
      <div className="p-4 overflow-y-auto no-scrollbar space-y-3">
        <div className="space-y-2">
          {periods.map((p) => {
            const active = p.key === activePeriodKey;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => handleSelect(p.key)}
                className={`w-full text-left rounded-2xl p-3.5 border-2 transition flex items-center justify-between gap-3 cursor-pointer ${
                  active
                    ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/40'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-[14px] text-slate-900 dark:text-white truncate">
                      {p.label}
                    </span>
                    {active && (
                      <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-extrabold shrink-0">
                        Aktif
                      </span>
                    )}
                  </div>
                  <div className="text-[11.5px] text-slate-500 mt-0.5">
                    {formatIsoDate(p.startDate)} – {formatIsoDate(p.endDate)}
                  </div>
                </div>
                <div
                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    active ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-300 dark:border-slate-600'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setMode('add')}
          className="w-full py-3.5 rounded-2xl bg-slate-900 dark:bg-sky-500 text-white font-extrabold text-[13.5px] flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" /> Tambah Periode Baru
        </button>
      </div>
    </ModalSheet>
  );
};
