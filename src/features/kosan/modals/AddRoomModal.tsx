import { BedDouble } from 'lucide-react';
import React, { useState } from 'react';

import { DropdownTrigger } from '@/components/common/DropdownTrigger';
import { ModalSheet } from '@/components/common/ModalSheet';
import { useKosan } from '@/context/KosanContext';
import { useUI } from '@/context/UIContext';
import type { BuildingName } from '@/types/models';
import { fmtRp } from '@/utils/formatters';

interface AddRoomModalProps {
  onClose: () => void;
}

const BUILDINGS: BuildingName[] = ['GS 05', 'GS 06'];

export const AddRoomModal: React.FC<AddRoomModalProps> = ({ onClose }) => {
  const { roomTypes, getRoomType, addNewRoom } = useKosan();
  const { showToast, openPicker } = useUI();

  const [building, setBuilding] = useState<BuildingName>('GS 05');
  const [code, setCode] = useState('');
  const [floor, setFloor] = useState('2');
  const [typeId, setTypeId] = useState(roomTypes[1]?.id ?? roomTypes[0]?.id ?? 'rt_ac');

  const selType = getRoomType(typeId);

  const handleOpenTypePicker = () => {
    openPicker(
      'Pilih Jenis Kamar',
      roomTypes.map((t) => ({
        value: t.id,
        label: `${t.name} — ${fmtRp(t.price)}/bln`,
        sub: t.desc,
      })),
      typeId,
      (val) => setTypeId(val),
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) return;
    const ok = addNewRoom(building, cleanCode, parseInt(floor, 10) || 1, typeId);
    if (!ok) {
      showToast(`Kamar ${cleanCode} sudah ada`);
      return;
    }
    onClose();
    showToast(`Kamar ${cleanCode} berhasil ditambah`);
  };

  return (
    <ModalSheet title="Tambah Kamar Baru" subtitle="Kamar baru akan otomatis berstatus Kosong." onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-4 space-y-3.5 overflow-y-auto no-scrollbar">
        <div>
          <label className="block text-[11.5px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
            Pilih Gedung
          </label>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
            {BUILDINGS.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBuilding(b)}
                className={`py-2.5 rounded-xl text-[13px] font-extrabold transition cursor-pointer ${
                  building === b
                    ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-400 shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11.5px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Nomor Kamar
            </label>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              placeholder={`cth: ${building === 'GS 05' ? '507' : '607'}`}
              className="w-full px-3.5 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[14px] font-extrabold uppercase text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-bold text-slate-500 uppercase tracking-wider mb-1">Lantai</label>
            <input
              type="number"
              min={1}
              max={5}
              value={floor}
              onChange={(e) => setFloor(e.target.value)}
              required
              className="w-full px-3.5 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[14px] font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        <DropdownTrigger
          label="Jenis Kamar"
          value={`${selType.name} • ${fmtRp(selType.price)}/bln`}
          icon={<BedDouble className="w-4 h-4" />}
          active
          onClick={handleOpenTypePicker}
        />

        <button
          type="submit"
          className="w-full py-3.5 rounded-2xl bg-slate-900 dark:bg-sky-500 text-white font-extrabold text-[14px] shadow-md active:scale-[0.98] transition cursor-pointer"
        >
          Simpan Kamar Baru
        </button>
      </form>
    </ModalSheet>
  );
};
