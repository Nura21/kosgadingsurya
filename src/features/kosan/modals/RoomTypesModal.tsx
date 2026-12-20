import { Plus } from 'lucide-react';
import React, { useState } from 'react';

import { ModalSheet } from '@/components/common/ModalSheet';
import { useKosan } from '@/context/KosanContext';
import { useUI } from '@/context/UIContext';
import { fmtRp } from '@/utils/formatters';

interface RoomTypesModalProps {
  onClose: () => void;
}

export const RoomTypesModal: React.FC<RoomTypesModalProps> = ({ onClose }) => {
  const { roomTypes, updateRoomTypePrice, addRoomType } = useKosan();
  const { showToast } = useUI();

  const [mode, setMode] = useState<'list' | 'add'>('list');
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(roomTypes.map((rt) => [rt.id, String(rt.price)])),
  );

  // Add form state
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const handleSavePrice = (typeId: string, name: string) => {
    const val = parseInt(priceDrafts[typeId] ?? '', 10);
    if (isNaN(val) || val < 100000) {
      showToast('Masukkan harga minimal Rp 100.000');
      return;
    }
    updateRoomTypePrice(typeId, val);
    showToast(`Harga ${name} diubah ke ${fmtRp(val)}`);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    const val = parseInt(newPrice, 10) || 1000000;
    if (!cleanName) return;
    addRoomType(cleanName, val, newDesc.trim());
    setNewName('');
    setNewPrice('');
    setNewDesc('');
    setMode('list');
    showToast(`Jenis kamar ${cleanName} ditambahkan`);
  };

  if (mode === 'add') {
    return (
      <ModalSheet title="Tambah Jenis Kamar" onBack={() => setMode('list')} onClose={onClose}>
        <form onSubmit={handleAddSubmit} className="p-4 space-y-3.5">
          <div>
            <label className="block text-[11.5px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Nama Jenis Kamar
            </label>
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
              placeholder="cth: Suite Balkon AC"
              className="w-full px-3.5 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[13.5px] font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Harga per Bulan (Rp)
            </label>
            <input
              type="number"
              step={50000}
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              required
              placeholder="cth: 1500000"
              className="w-full px-3.5 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[13.5px] font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Fasilitas Ringkas
            </label>
            <input
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="cth: KM Dalam • AC • Wi-Fi"
              className="w-full px-3.5 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[13.5px] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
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
    <ModalSheet title="Jenis Kamar & Harga" onClose={onClose}>
      <div className="relative flex-1 overflow-hidden flex flex-col">
        <div className="p-4 pb-20 overflow-y-auto no-scrollbar space-y-3">
          {roomTypes.map((t) => (
            <div key={t.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-extrabold text-[14px] text-slate-900 dark:text-white">{t.name}</div>
                  <div className="text-[12px] text-slate-500 mt-0.5">{t.desc}</div>
                </div>
                <div className="font-display font-extrabold text-[14px] text-sky-600 tabular-nums shrink-0">
                  {fmtRp(t.price)}
                </div>
              </div>
              <div className="mt-2.5 flex items-center gap-2">
                <input
                  type="number"
                  step={50000}
                  value={priceDrafts[t.id] ?? String(t.price)}
                  onChange={(e) => setPriceDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[13px] font-bold text-slate-900 dark:text-white tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => handleSavePrice(t.id, t.name)}
                  className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-sky-500 text-white text-[12.5px] font-bold cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setMode('add')}
          title="Tambah Jenis Kamar"
          aria-label="Tambah Jenis Kamar"
          className="absolute right-4 bottom-4 z-20 px-4 py-3 rounded-full bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-[13px] shadow-xl flex items-center gap-1.5 active:scale-95 transition cursor-pointer"
        >
          <Plus className="w-5 h-5" /> Tambah
        </button>
      </div>
    </ModalSheet>
  );
};
