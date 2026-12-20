import { Building2, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';

import { DropdownTrigger } from '@/components/common/DropdownTrigger';
import { useKosan } from '@/context/KosanContext';
import { useUI } from '@/context/UIContext';
import { fmtRp } from '@/utils/formatters';

interface KamarTabProps {
  onOpenRoomDetail: (roomId: string) => void;
}

type StatusFilter = 'ALL' | 'LUNAS' | 'BELUM_BAYAR' | 'KOSONG';

const STATUS_LABELS: Record<StatusFilter, string> = {
  ALL: 'Semua',
  LUNAS: 'Lunas',
  BELUM_BAYAR: 'Belum Bayar',
  KOSONG: 'Kosong',
};

export const KamarTab: React.FC<KamarTabProps> = ({ onOpenRoomDetail }) => {
  const { rooms, activePeriod, getRoomType, getPaidTxForRoomInMonth } = useKosan();
  const { openPicker } = useUI();

  const [building, setBuilding] = useState<'ALL' | 'GS 05' | 'GS 06'>('ALL');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [search, setSearch] = useState('');

  const filteredRooms = useMemo(() => {
    const mk = activePeriod.key;
    const q = search.trim().toLowerCase();

    return rooms
      .filter((r) => {
        if (building !== 'ALL' && r.building !== building) return false;
        const paidTx = r.occupied ? getPaidTxForRoomInMonth(r.id, mk) : null;
        if (status === 'KOSONG' && r.occupied) return false;
        if (status === 'LUNAS' && (!r.occupied || !paidTx)) return false;
        if (status === 'BELUM_BAYAR' && (!r.occupied || paidTx)) return false;
        if (q) {
          const rName = r.resident ? r.resident.name.toLowerCase() : 'kosong';
          if (!(r.id.toLowerCase().includes(q) || rName.includes(q))) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const rank = (r: typeof a) => {
          if (!r.occupied) return 0; // Kosong first
          return getPaidTxForRoomInMonth(r.id, mk) ? 2 : 1; // Belum Bayar second, Lunas third
        };
        const diff = rank(a) - rank(b);
        return diff !== 0 ? diff : a.id.localeCompare(b.id);
      });
  }, [rooms, activePeriod.key, building, status, search, getPaidTxForRoomInMonth]);

  const hasFilter = building !== 'ALL' || status !== 'ALL' || search.trim().length > 0;

  const openBuildingPicker = () => {
    openPicker(
      'Pilih Gedung',
      [
        { value: 'ALL', label: 'Semua Gedung', sub: 'Tampilkan GS 05 & GS 06' },
        { value: 'GS 05', label: 'GS 05', sub: `${rooms.filter((r) => r.building === 'GS 05').length} kamar di GS 05` },
        { value: 'GS 06', label: 'GS 06', sub: `${rooms.filter((r) => r.building === 'GS 06').length} kamar di GS 06` },
      ],
      building,
      (val) => setBuilding(val as 'ALL' | 'GS 05' | 'GS 06'),
    );
  };

  const openStatusPicker = () => {
    openPicker(
      'Pilih Status Kamar',
      [
        { value: 'ALL', label: 'Semua Status', sub: 'Tampilkan semua kamar', dot: 'bg-slate-400' },
        { value: 'LUNAS', label: 'Lunas', sub: 'Penghuni sudah bayar periode aktif', dot: 'bg-emerald-500' },
        { value: 'BELUM_BAYAR', label: 'Belum Bayar', sub: 'Penghuni belum bayar periode aktif', dot: 'bg-amber-500' },
        { value: 'KOSONG', label: 'Kosong', sub: 'Kamar kosong siap diisi penghuni baru', dot: 'bg-sky-500' },
      ],
      status,
      (val) => setStatus(val as StatusFilter),
    );
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-3">
        <h1 className="font-display text-[21px] font-extrabold text-slate-900 dark:text-white">Kamar</h1>
        {hasFilter && (
          <button
            type="button"
            onClick={() => {
              setBuilding('ALL');
              setStatus('ALL');
              setSearch('');
            }}
            className="text-[12px] font-bold text-sky-600 dark:text-sky-400 px-2.5 py-1 rounded-xl bg-sky-50 dark:bg-sky-950/50 cursor-pointer"
          >
            Reset Filter
          </button>
        )}
      </div>

      {/* Search */}
      <div className="relative mb-2.5">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari kamar (505) atau nama penghuni..."
          className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-[13px] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            aria-label="Hapus pencarian"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Dropdown Filters */}
      <div className="grid grid-cols-2 gap-2 mb-3.5">
        <DropdownTrigger
          label="Gedung"
          value={building === 'ALL' ? 'Semua' : building}
          icon={<Building2 className="w-4 h-4" />}
          active={building !== 'ALL'}
          onClick={openBuildingPicker}
        />
        <DropdownTrigger
          label="Status"
          value={STATUS_LABELS[status]}
          icon={<SlidersHorizontal className="w-4 h-4" />}
          active={status !== 'ALL'}
          onClick={openStatusPicker}
        />
      </div>

      {/* Room Cards */}
      <div className="space-y-2.5">
        {filteredRooms.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center text-[13px] text-slate-400">
            Tidak ada kamar yang sesuai filter.
          </div>
        ) : (
          filteredRooms.map((r) => {
            const rt = getRoomType(r.typeId);
            const paidTx = r.occupied ? getPaidTxForRoomInMonth(r.id, activePeriod.key) : null;

            if (!r.occupied) {
              return (
                <div
                  key={r.id}
                  onClick={() => onOpenRoomDetail(r.id)}
                  className="cursor-pointer rounded-[22px] bg-white dark:bg-slate-900 border-2 border-dashed border-sky-300/80 dark:border-sky-800 hover:border-sky-500 p-4 flex items-center justify-between gap-3 transition active:scale-[0.985]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-display font-extrabold text-[15px] flex flex-col items-center justify-center shrink-0">
                      <span>{r.id}</span>
                      <span className="text-[9px] font-bold opacity-75">Lt.{r.floor}</span>
                    </div>
                    <div className="min-w-0">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300 text-[10px] font-extrabold uppercase">
                        Kosong
                      </span>
                      <div className="text-[13px] font-extrabold text-slate-800 dark:text-slate-100 truncate mt-0.5">
                        {rt.name}
                      </div>
                      <div className="text-[12px] font-bold text-sky-600 tabular-nums">{fmtRp(rt.price)}/bln</div>
                    </div>
                  </div>
                  <div className="shrink-0 flex items-center gap-1 text-[12px] font-extrabold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 px-3 py-2 rounded-xl">
                    Isi <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              );
            }

            return (
              <div
                key={r.id}
                onClick={() => onOpenRoomDetail(r.id)}
                className="cursor-pointer rounded-[22px] bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3.5 shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:border-sky-400 transition"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-2xl font-display font-extrabold text-[15px] flex flex-col items-center justify-center shrink-0 ${
                        paidTx
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-white'
                          : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      <span>{r.id}</span>
                      <span className="text-[9px] font-bold opacity-70">Lt.{r.floor}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="font-extrabold text-[14.5px] text-slate-900 dark:text-white truncate">
                        {r.resident?.name}
                      </div>
                      <div className="text-[12px] text-slate-500 dark:text-slate-400 truncate">
                        {rt.name} •{' '}
                        <span className="font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                          {fmtRp(rt.price)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold ${
                        paidTx ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {paidTx ? 'Lunas' : 'Belum Bayar'}
                    </span>
                    <span className="text-[11px] text-slate-400 font-semibold">Detail ›</span>
                  </div>
                </div>
                <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    {r.inventory.length} barang • {r.contacts.length} kerabat
                  </span>
                  <span className={r.skSigned ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'}>
                    {r.skSigned ? '✓ Perjanjian Sah' : 'Perjanjian Belum TTD'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
