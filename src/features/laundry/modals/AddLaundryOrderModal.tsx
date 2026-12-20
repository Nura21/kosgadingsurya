import { DoorOpen, Plus, Shirt, Trash2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';

import { DropdownTrigger } from '@/components/common/DropdownTrigger';
import { ModalSheet } from '@/components/common/ModalSheet';
import { useKosan } from '@/context/KosanContext';
import { useLaundry } from '@/context/LaundryContext';
import { useUI } from '@/context/UIContext';
import type { LaundryCategory, LaundryDraftItem, LaundryOrderItem } from '@/types/models';
import { fmtRp } from '@/utils/formatters';

interface AddLaundryOrderModalProps {
  onClose: () => void;
}

export const AddLaundryOrderModal: React.FC<AddLaundryOrderModalProps> = ({ onClose }) => {
  const { rooms, getRoomById } = useKosan();
  const { varsKiloan, varsSatuan, satuanItems, createOrder } = useLaundry();
  const { openPicker, showToast } = useUI();

  const occupiedRooms = useMemo(() => rooms.filter((r) => r.occupied && r.resident), [rooms]);
  const [roomId, setRoomId] = useState(occupiedRooms[0]?.id ?? '501');

  const [draftItems, setDraftItems] = useState<LaundryDraftItem[]>(() => [
    {
      uid: 'di_init',
      type: 'kiloan',
      varIds: varsKiloan.slice(0, 2).map((v) => v.id),
      satuanId: satuanItems[0]?.id ?? '',
      qty: 2,
    },
  ]);

  const calcSubtotal = (it: LaundryDraftItem): number => {
    const qty = Number(it.qty) || 0;
    if (it.type === 'kiloan') {
      const rate = varsKiloan.filter((v) => it.varIds.includes(v.id)).reduce((s, v) => s + v.price, 0);
      return rate * qty;
    }
    const barang = satuanItems.find((x) => x.id === it.satuanId) ?? satuanItems[0];
    const base = barang ? barang.price : 0;
    const extra = varsSatuan.filter((v) => it.varIds.includes(v.id)).reduce((s, v) => s + v.price, 0);
    return (base + extra) * qty;
  };

  const grandTotal = draftItems.reduce((sum, it) => sum + calcSubtotal(it), 0);
  const selectedRoom = getRoomById(roomId) ?? occupiedRooms[0];

  const openRoomPicker = () => {
    openPicker(
      'Pilih Kamar Penghuni',
      occupiedRooms.map((r) => ({
        value: r.id,
        label: `Kamar ${r.id} — ${r.resident?.name ?? ''}`,
        sub: `${r.building} • Lantai ${r.floor}`,
      })),
      roomId,
      (val) => setRoomId(val),
    );
  };

  const openSatuanPicker = (uid: string, currentSatuanId: string) => {
    openPicker(
      'Pilih Barang Satuan',
      satuanItems.map((x) => ({
        value: x.id,
        label: `${x.name} — ${fmtRp(x.price)}/${x.unit}`,
      })),
      currentSatuanId,
      (val) => {
        setDraftItems((prev) => prev.map((it) => (it.uid === uid ? { ...it, satuanId: val } : it)));
      },
    );
  };

  const addDraftItem = (type: LaundryCategory) => {
    const defVar =
      type === 'kiloan' ? (varsKiloan[0] ? [varsKiloan[0].id] : []) : varsSatuan[0] ? [varsSatuan[0].id] : [];
    setDraftItems((prev) => [
      ...prev,
      {
        uid: `di_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        type,
        varIds: defVar,
        satuanId: satuanItems[0]?.id ?? '',
        qty: type === 'kiloan' ? 2 : 1,
      },
    ]);
  };

  const removeDraftItem = (uid: string) => {
    setDraftItems((prev) => (prev.length <= 1 ? prev : prev.filter((x) => x.uid !== uid)));
  };

  const toggleDraftVar = (uid: string, varId: string) => {
    setDraftItems((prev) =>
      prev.map((it) => {
        if (it.uid !== uid) return it;
        const exists = it.varIds.includes(varId);
        return {
          ...it,
          varIds: exists ? it.varIds.filter((id) => id !== varId) : [...it.varIds, varId],
        };
      }),
    );
  };

  const updateDraftQty = (uid: string, val: string) => {
    const qty = parseFloat(val) || 0;
    setDraftItems((prev) => prev.map((it) => (it.uid === uid ? { ...it, qty } : it)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const builtItems: Omit<LaundryOrderItem, 'id'>[] = [];

    for (const it of draftItems) {
      const qty = Number(it.qty) || 0;
      if (qty <= 0) continue;
      if (it.type === 'kiloan') {
        const picked = varsKiloan.filter((v) => it.varIds.includes(v.id));
        if (picked.length === 0) {
          showToast('Pilih minimal 1 layanan pada item Kiloan');
          return;
        }
        const rate = picked.reduce((s, v) => s + v.price, 0);
        builtItems.push({
          type: 'kiloan',
          desc: picked.map((v) => v.name).join(' + '),
          qty,
          unit: 'kg',
          subtotal: rate * qty,
        });
      } else {
        const barang = satuanItems.find((x) => x.id === it.satuanId) ?? satuanItems[0];
        const picked = varsSatuan.filter((v) => it.varIds.includes(v.id));
        const base = barang ? barang.price : 0;
        const extra = picked.reduce((s, v) => s + v.price, 0);
        const lbl =
          (barang ? barang.name : 'Satuan') + (picked.length ? ' • ' + picked.map((v) => v.name).join(' + ') : '');
        builtItems.push({
          type: 'satuan',
          desc: lbl,
          qty,
          unit: barang ? barang.unit : 'pcs',
          subtotal: (base + extra) * qty,
        });
      }
    }

    if (builtItems.length === 0) {
      showToast('Tambahkan minimal 1 item pesanan');
      return;
    }

    const rName = selectedRoom?.resident?.name || 'Penghuni';
    createOrder(selectedRoom?.id ?? roomId, rName, builtItems);
    onClose();
    showToast(`Pesanan Kamar ${selectedRoom?.id ?? roomId} tersimpan`);
  };

  return (
    <ModalSheet title="Tambah Pesanan" onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-4 space-y-3.5 overflow-y-auto no-scrollbar">
        <DropdownTrigger
          label="Kamar Penghuni"
          value={selectedRoom?.resident ? `Kamar ${selectedRoom.id} — ${selectedRoom.resident.name}` : 'Pilih Kamar'}
          icon={<DoorOpen className="w-4 h-4" />}
          onClick={openRoomPicker}
        />

        <div className="space-y-3">
          {draftItems.map((it, idx) => {
            const isKilo = it.type === 'kiloan';
            const vars = isKilo ? varsKiloan : varsSatuan;
            const barang = satuanItems.find((x) => x.id === it.satuanId) ?? satuanItems[0];
            const sub = calcSubtotal(it);

            return (
              <div
                key={it.uid}
                className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-[10.5px] font-extrabold uppercase ${
                        isKilo ? 'bg-sky-100 text-sky-700' : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      {isKilo ? 'Kiloan' : 'Satuan'} #{idx + 1}
                    </span>
                    <span className="text-[12.5px] font-extrabold text-slate-800 dark:text-white tabular-nums">
                      {fmtRp(sub)}
                    </span>
                  </div>
                  {draftItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeDraftItem(it.uid)}
                      aria-label="Hapus item"
                      className="w-7 h-7 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center active:scale-95 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {!isKilo && (
                  <DropdownTrigger
                    label="Barang Satuan"
                    value={barang ? `${barang.name} • ${fmtRp(barang.price)}/${barang.unit}` : 'Pilih Barang'}
                    icon={<Shirt className="w-4 h-4" />}
                    active
                    onClick={() => openSatuanPicker(it.uid, it.satuanId)}
                  />
                )}

                <div>
                  <div className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Pilih Layanan {isKilo ? 'Kiloan' : 'Satuan'}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {vars.map((v) => {
                      const on = it.varIds.includes(v.id);
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => toggleDraftVar(it.uid, v.id)}
                          className={`px-3 py-1.5 rounded-xl border text-[11.5px] font-extrabold transition active:scale-95 cursor-pointer ${
                            on
                              ? isKilo
                                ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                                : 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {v.name} ({fmtRp(v.price)})
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11.5px] font-bold text-slate-500">
                    {isKilo ? 'Berat (kg)' : 'Jumlah (pcs)'}
                  </span>
                  <input
                    type="number"
                    step={isKilo ? 0.5 : 1}
                    min={isKilo ? 0.5 : 1}
                    value={it.qty}
                    onChange={(e) => updateDraftQty(it.uid, e.target.value)}
                    required
                    className="w-24 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[13.5px] font-extrabold text-center text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => addDraftItem('kiloan')}
            className="py-2.5 rounded-2xl border-2 border-dashed border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300 font-extrabold text-[12px] flex items-center justify-center gap-1 active:scale-95 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Kiloan
          </button>
          <button
            type="button"
            onClick={() => addDraftItem('satuan')}
            className="py-2.5 rounded-2xl border-2 border-dashed border-indigo-300 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-extrabold text-[12px] flex items-center justify-center gap-1 active:scale-95 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Satuan
          </button>
        </div>

        <div className="rounded-2xl bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-800 px-4 py-3 flex items-center justify-between">
          <span className="text-[12.5px] font-bold text-sky-800 dark:text-sky-300">
            Total ({draftItems.length} item)
          </span>
          <span className="font-display text-[18px] font-extrabold text-sky-700 dark:text-sky-300 tabular-nums">
            {fmtRp(grandTotal)}
          </span>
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
};
