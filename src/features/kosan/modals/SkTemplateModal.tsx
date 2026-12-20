import { Trash2 } from 'lucide-react';
import React, { useState } from 'react';

import { ModalSheet } from '@/components/common/ModalSheet';
import { useKosan } from '@/context/KosanContext';

interface SkTemplateModalProps {
  onClose: () => void;
}

export const SkTemplateModal: React.FC<SkTemplateModalProps> = ({ onClose }) => {
  const { skClauses, addSkClause, removeSkClause } = useKosan();
  const [newText, setNewText] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;
    addSkClause(newText.trim());
    setNewText('');
  };

  return (
    <ModalSheet title="Aturan Surat Perjanjian" onClose={onClose}>
      <div className="p-4 overflow-y-auto no-scrollbar space-y-2.5">
        {skClauses.map((clause, idx) => (
          <div
            key={idx}
            className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3 flex items-start justify-between gap-2 text-[12.5px] text-slate-700 dark:text-slate-300"
          >
            <span>
              <strong>{idx + 1}.</strong> {clause}
            </span>
            <button
              type="button"
              onClick={() => removeSkClause(idx)}
              aria-label="Hapus aturan"
              className="text-slate-400 hover:text-rose-500 shrink-0 p-1 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
        <form onSubmit={handleAdd} className="pt-2 flex gap-2">
          <input
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            required
            placeholder="Tambah poin aturan baru..."
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[13px] text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-sky-600 text-white font-extrabold text-[14px] cursor-pointer"
          >
            +
          </button>
        </form>
      </div>
    </ModalSheet>
  );
};
