import { Plus, Trash2 } from 'lucide-react';
import React, { useState } from 'react';

import { ModalSheet } from '@/components/common/ModalSheet';
import { useLaundry } from '@/context/LaundryContext';
import { useUI } from '@/context/UIContext';
import { fmtRp } from '@/utils/formatters';

type SubTab = 'kiloan' | 'satuan' | 'barang';

interface LaundryVarsModalProps {
  onClose: () => void;
}

export const LaundryVarsModal: React.FC<LaundryVarsModalProps> = ({ onClose }) => {
  const {
    varsKiloan,
    varsSatuan,
    satuanItems,
    updateServiceVarPrice,
    addServiceVar,
    deleteServiceVar,
    updateSatuanItemPrice,
    addSatuanItem,
    deleteSatuanItem,
  } = useLaundry();
  const { showToast, openConfirm } = useUI();

  const [subTab, setSubTab] = useState<SubTab>('kiloan');
  const [view, setView] = useState<'list' | 'add'>('list');

  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  // Add form state
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newUnit, setNewUnit] = useState('kg');

  const openAddForm = () => {
    setNewName('');
    setNewPrice('');
    setNewUnit(subTab === 'kiloan' ? 'kg' : 'pcs');
    setView('add');
  };

  const handleSaveVarPrice = (
    category: 'kiloan' | 'satuan',
    id: string,
    name: string,
    unit: string,
    fallbackPrice: number,
  ) => {
    const raw = priceDrafts[id] ?? String(fallbackPrice);
    const val = parseInt(raw, 10);
    if (isNaN(val) || val < 500) {
      showToast('Masukkan harga yang valid');
      return;
    }
    updateServiceVarPrice(category, id, val);
    showToast(`Layanan ${name} diubah ke ${fmtRp(val)}/${unit}`);
  };

  const handleSaveSatuanPrice = (id: string, name: string, unit: string, fallbackPrice: number) => {
    const raw = priceDrafts[id] ?? String(fallbackPrice);
    const val = parseInt(raw, 10);
    if (isNaN(val) || val < 500) {
      showToast('Masukkan harga yang valid');
      return;
    }
    updateSatuanItemPrice(id, val);
    showToast(`Harga ${name} diubah ke ${fmtRp(val)}/${unit}`);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    const val = parseInt(newPrice, 10) || 5000;
    const cleanUnit = newUnit.trim() || (subTab === 'kiloan' ? 'kg' : 'pcs');
    if (!cleanName) return;

    if (subTab === 'barang') {
      addSatuanItem(cleanName, val, cleanUnit);
      showToast(`Item ${cleanName} ditambahkan`);
    } else {
      addServiceVar(subTab, cleanName, val, cleanUnit);
      showToast(`Layanan ${cleanName} ditambahkan`);
    }
    setView('list');
  };

  if (view === 'add') {
    const title =
      subTab === 'barang'
        ? 'Tambah Jenis Barang'
        : subTab === 'kiloan'
          ? 'Tambah Layanan Kiloan'
          : 'Tambah Layanan Satuan';

    return (
      <ModalSheet title={title} onBack={() => setView('list')} onClose={onClose}>
        <form onSubmit={handleAddSubmit} className="p-4 space-y-3.5">
          <div>
            <label className="block text-[11.5px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              {subTab === 'barang' ? 'Nama Item' : 'Nama Layanan'}
            </label>
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
              placeholder={
                subTab === 'barang' ? 'cth: Baju / Celana / Sprei / Sepatu' : 'cth: Cuci / Setrika / Lipat / Pewangi'
              }
              className="w-full px-3.5 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[13.5px] font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11.5px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Harga (Rp)
              </label>
              <input
                type="number"
                step={500}
                min={500}
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                required
                placeholder={subTab === 'kiloan' ? '8000' : subTab === 'barang' ? '10000' : '4000'}
                className="w-full px-3.5 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[13.5px] font-extrabold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Satuan
              </label>
              <input
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                required
                placeholder={subTab === 'kiloan' ? 'kg' : 'pcs / set'}
                className="w-full px-3.5 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[13.5px] font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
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

  const isKilo = subTab === 'kiloan';
  const isSatuan = subTab === 'satuan';
  const isBarang = subTab === 'barang';
  const hint = isKilo
    ? 'Tarif jasa laundry yang dihitung per kilogram (kg).'
    : isSatuan
      ? 'Tarif jasa tambahan per potong untuk cucian satuan.'
      : 'Jenis pakaian & barang satuan beserta tarif dasarnya.';

  const activeVars = isKilo ? varsKiloan : varsSatuan;

  return (
    <ModalSheet title="Layanan & Tarif" onClose={onClose}>
      <div className="px-4 pt-3 pb-1 shrink-0 space-y-2">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setSubTab('kiloan')}
            className={`py-2 rounded-xl text-[12px] font-extrabold transition cursor-pointer ${
              isKilo ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-400 shadow-xs' : 'text-slate-500'
            }`}
          >
            Kiloan
          </button>
          <button
            type="button"
            onClick={() => setSubTab('satuan')}
            className={`py-2 rounded-xl text-[12px] font-extrabold transition cursor-pointer ${
              isSatuan ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-400 shadow-xs' : 'text-slate-500'
            }`}
          >
            Satuan
          </button>
          <button
            type="button"
            onClick={() => setSubTab('barang')}
            className={`py-2 rounded-xl text-[12px] font-extrabold transition cursor-pointer ${
              isBarang
                ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-500'
            }`}
          >
            Jenis Barang
          </button>
        </div>
        <p className="text-[11.5px] text-slate-400 px-1">{hint}</p>
      </div>

      <div className="relative flex-1 overflow-hidden flex flex-col">
        <div className="p-4 pt-2 pb-20 overflow-y-auto no-scrollbar space-y-3">
          {isBarang
            ? satuanItems.map((s) => (
                <div key={s.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-extrabold text-[14.5px] text-slate-900 dark:text-white">{s.name}</div>
                    <div className="text-right">
                      <span className="font-display font-extrabold text-[14.5px] text-emerald-600 tabular-nums">
                        {fmtRp(s.price)}
                      </span>
                      <span className="text-[11px] font-bold text-slate-400">/{s.unit}</span>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[12px] font-bold text-slate-400">
                        Rp
                      </span>
                      <input
                        type="number"
                        step={500}
                        min={500}
                        value={priceDrafts[s.id] ?? String(s.price)}
                        onChange={(e) => setPriceDrafts((prev) => ({ ...prev, [s.id]: e.target.value }))}
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[13px] font-bold text-slate-900 dark:text-white tabular-nums"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveSatuanPrice(s.id, s.name, s.unit, s.price)}
                      className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-sky-500 text-white text-[12.5px] font-bold active:scale-95 transition cursor-pointer"
                    >
                      Simpan
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openConfirm({
                          title: `Hapus ${s.name}?`,
                          desc: 'Item ini akan dihapus dari daftar satuan.',
                          okLabel: 'Ya, Hapus',
                          okColor: 'bg-rose-600',
                          onOk: () => {
                            deleteSatuanItem(s.id);
                            showToast(`${s.name} dihapus`);
                          },
                        })
                      }
                      aria-label={`Hapus ${s.name}`}
                      className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-500 flex items-center justify-center shrink-0 active:scale-95 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            : activeVars.map((v) => (
                <div key={v.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-extrabold text-[14.5px] text-slate-900 dark:text-white">{v.name}</div>
                    <div className="text-right">
                      <span
                        className={`font-display font-extrabold text-[14.5px] tabular-nums ${
                          isKilo ? 'text-sky-600' : 'text-indigo-600'
                        }`}
                      >
                        {fmtRp(v.price)}
                      </span>
                      <span className="text-[11px] font-bold text-slate-400">/{v.unit}</span>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[12px] font-bold text-slate-400">
                        Rp
                      </span>
                      <input
                        type="number"
                        step={500}
                        min={500}
                        value={priceDrafts[v.id] ?? String(v.price)}
                        onChange={(e) => setPriceDrafts((prev) => ({ ...prev, [v.id]: e.target.value }))}
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[13px] font-bold text-slate-900 dark:text-white tabular-nums"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveVarPrice(v.category, v.id, v.name, v.unit, v.price)}
                      className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-sky-500 text-white text-[12.5px] font-bold active:scale-95 transition cursor-pointer"
                    >
                      Simpan
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openConfirm({
                          title: `Hapus Layanan ${v.name}?`,
                          desc: 'Layanan ini akan dihapus dari daftar.',
                          okLabel: 'Ya, Hapus',
                          okColor: 'bg-rose-600',
                          onOk: () => {
                            deleteServiceVar(v.category, v.id);
                            showToast(`Layanan ${v.name} dihapus`);
                          },
                        })
                      }
                      aria-label={`Hapus ${v.name}`}
                      className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-500 flex items-center justify-center shrink-0 active:scale-95 transition cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="absolute right-4 bottom-4 z-20 px-4 py-3 rounded-full bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-[13px] shadow-xl flex items-center gap-1.5 active:scale-95 transition cursor-pointer"
        >
          <Plus className="w-5 h-5" /> Tambah
        </button>
      </div>
    </ModalSheet>
  );
};
