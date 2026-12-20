import { Calendar, CalendarRange, CheckCircle2, Download, Image as ImageIcon, Plus, Shirt } from 'lucide-react';
import React, { useMemo } from 'react';

import { DropdownTrigger } from '@/components/common/DropdownTrigger';
import { InteractiveWaves } from '@/components/common/InteractiveWaves';
import { ThemeToggleButton } from '@/components/common/ThemeToggleButton';
import { useKosan } from '@/context/KosanContext';
import { useLaundry } from '@/context/LaundryContext';
import { useUI } from '@/context/UIContext';
import { generateLaundryInvoicePdf } from '@/services/pdfService';
import type { LaundryOrder } from '@/types/models';
import { fmtRp, getLaundryMonthLabel, LAUNDRY_MONTHS } from '@/utils/formatters';

interface PesananTabProps {
  onOpenAddOrder: () => void;
  onOpenPayOrder: (orderId: string) => void;
  onOpenViewProof: (orderId: string) => void;
}

const YEARS = ['2025', '2026', '2027'];

export const PesananTab: React.FC<PesananTabProps> = ({ onOpenAddOrder, onOpenPayOrder, onOpenViewProof }) => {
  const { getRoomById } = useKosan();
  const { darkMode, toggleDarkMode, filterMonth, filterYear, setFilterMonth, setFilterYear, orders, paymentConfig } =
    useLaundry();
  const { openPicker, showToast } = useUI();

  const filteredOrders = useMemo(
    () =>
      orders.filter((o) => {
        const yOk = (o.year || '2026') === filterYear;
        const mOk = filterMonth === 'ALL' || (o.month || '12') === filterMonth;
        return yOk && mOk;
      }),
    [orders, filterMonth, filterYear],
  );

  const doneRevenue = useMemo(
    () => filteredOrders.filter((o) => o.status === 'Lunas').reduce((sum, o) => sum + o.total, 0),
    [filteredOrders],
  );

  const monthLabel = getLaundryMonthLabel(filterMonth);
  const isNight = darkMode;

  const openMonthPicker = () => {
    openPicker(
      'Pilih Bulan',
      LAUNDRY_MONTHS.map((m) => ({
        value: m.value,
        label: m.label,
        sub: m.value === 'ALL' ? `Semua pesanan tahun ${filterYear}` : `Pesanan bulan ${m.label} ${filterYear}`,
      })),
      filterMonth,
      (val) => setFilterMonth(val),
    );
  };

  const openYearPicker = () => {
    openPicker(
      'Pilih Tahun',
      YEARS.map((y) => ({
        value: y,
        label: y,
        sub: `Daftar pesanan tahun ${y}`,
      })),
      filterYear,
      (val) => setFilterYear(val),
    );
  };

  const handleDownloadPdf = async (order: LaundryOrder) => {
    const rm = getRoomById(order.roomId);
    const rName = rm?.resident?.name || order.residentName || 'Penghuni';
    try {
      const fileName = await generateLaundryInvoicePdf(order, rName, paymentConfig);
      showToast(`${fileName} diunduh`);
    } catch {
      showToast('Gagal membuat PDF invoice');
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <h1 className="font-display text-[21px] font-extrabold text-slate-900 dark:text-white leading-tight">
          Manajemen Laundry
        </h1>
        <ThemeToggleButton isDark={darkMode} onToggle={toggleDarkMode} />
      </div>

      {/* Hero Card with Interactive Waves */}
      <div
        data-wave-container
        className="rounded-[26px] px-5 py-6 text-white relative overflow-hidden shadow-[0_14px_30px_-8px_rgba(12,74,110,0.45)] mb-4"
        style={{
          background: isNight
            ? 'linear-gradient(135deg, #030917 0%, #0A1B38 55%, #0F2E5A 100%)'
            : 'linear-gradient(135deg, #071A33 0%, #0F2F56 55%, #0C4A6E 100%)',
        }}
      >
        {isNight ? (
          <>
            <div
              className="pointer-events-none absolute -top-10 -right-8 w-36 h-36 rounded-full anim-sun"
              style={{
                background:
                  'radial-gradient(circle, rgba(186,230,253,0.34) 0%, rgba(56,189,248,0.12) 45%, transparent 72%)',
              }}
            />
            <svg
              className="pointer-events-none absolute top-3.5 right-4 w-14 h-14 text-sky-100/80 anim-sun"
              viewBox="0 0 64 64"
              fill="none"
            >
              <path
                d="M40 16a16 16 0 1 0 11 27.5A13 13 0 0 1 40 16Z"
                fill="currentColor"
                fillOpacity="0.32"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
            <svg
              className="pointer-events-none absolute top-3 left-1/2 w-24 h-12 text-sky-100/70"
              viewBox="0 0 100 50"
              fill="currentColor"
            >
              <circle cx="14" cy="14" r="1.4" className="anim-star" />
              <circle cx="44" cy="8" r="1.1" className="anim-star" style={{ animationDelay: '0.8s' }} />
              <circle cx="72" cy="18" r="1.5" className="anim-star" style={{ animationDelay: '1.5s' }} />
              <circle cx="30" cy="28" r="1" className="anim-star" style={{ animationDelay: '0.4s' }} />
            </svg>
          </>
        ) : (
          <>
            <div
              className="pointer-events-none absolute -top-10 -right-8 w-36 h-36 rounded-full anim-sun"
              style={{
                background:
                  'radial-gradient(circle, rgba(251,191,36,0.34) 0%, rgba(245,158,11,0.12) 45%, transparent 72%)',
              }}
            />
            <svg
              className="pointer-events-none absolute top-3 right-3.5 w-16 h-16 text-amber-300/35 anim-sun"
              viewBox="0 0 64 64"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <circle cx="32" cy="34" r="10" fill="currentColor" fillOpacity="0.25" />
              <path d="M32 14v5M18 20l3.5 3.5M46 20l-3.5 3.5M12 34h5M47 34h5" />
            </svg>
          </>
        )}

        <InteractiveWaves
          mode={isNight ? 'hero-night' : 'hero-day'}
          className="absolute inset-x-0 bottom-0 w-full h-16 z-0"
        />

        <div className="relative z-10 py-1">
          <div className="font-display text-[32px] font-extrabold tracking-tight tabular-nums leading-none">
            {fmtRp(doneRevenue)}
          </div>
        </div>
      </div>

      {/* Header List + Tambah Button */}
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 className="font-display text-[15px] font-extrabold text-slate-900 dark:text-white">Daftar Pesanan</h2>
        <button
          type="button"
          onClick={onOpenAddOrder}
          className="px-3.5 py-2 rounded-2xl bg-slate-900 dark:bg-sky-500 text-white font-extrabold text-[12.5px] flex items-center gap-1.5 shadow-sm active:scale-95 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Tambah
        </button>
      </div>

      {/* Filter Bulan & Tahun */}
      <div className="grid grid-cols-2 gap-2 mb-3.5">
        <DropdownTrigger
          label="Bulan"
          value={monthLabel}
          icon={<Calendar className="w-4 h-4" />}
          active={filterMonth !== 'ALL'}
          onClick={openMonthPicker}
        />
        <DropdownTrigger
          label="Tahun"
          value={filterYear}
          icon={<CalendarRange className="w-4 h-4" />}
          active
          onClick={openYearPicker}
        />
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {filteredOrders.length === 0 ? (
          <div className="rounded-[24px] bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-7 text-center shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-2.5">
              <Shirt className="w-6 h-6" />
            </div>
            <div className="font-display font-extrabold text-[14.5px] text-slate-800 dark:text-white">
              Belum Ada Pesanan
            </div>
            <p className="text-[12.5px] text-slate-500 mt-1">
              Belum ada pesanan pada {filterMonth === 'ALL' ? `tahun ${filterYear}` : `${monthLabel} ${filterYear}`}.
            </p>
          </div>
        ) : (
          filteredOrders.map((o) => {
            const rm = getRoomById(o.roomId);
            const rName = rm?.resident?.name || o.residentName || 'Penghuni';
            const isPaid = o.status === 'Lunas';

            return (
              <div
                key={o.id}
                className="rounded-[24px] bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 shadow-[0_3px_12px_rgba(15,23,42,0.04)]"
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-slate-900 dark:bg-sky-500 text-white font-display font-extrabold text-[13px] flex items-center justify-center shrink-0">
                      {o.roomId}
                    </div>
                    <div className="font-extrabold text-[15px] text-slate-900 dark:text-white truncate">{rName}</div>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                      isPaid
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {isPaid ? 'Lunas' : 'Belum Bayar'}
                  </span>
                </div>

                <div className="mt-3 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 p-3 space-y-2">
                  {o.items.map((it) => (
                    <div key={it.id} className="flex items-center justify-between gap-2 text-[12.5px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-extrabold uppercase shrink-0 ${
                            it.type === 'kiloan'
                              ? 'bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300'
                              : 'bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300'
                          }`}
                        >
                          {it.type}
                        </span>
                        <span className="text-slate-700 dark:text-slate-200 font-semibold truncate">
                          {it.desc} ({it.qty} {it.unit})
                        </span>
                      </div>
                      <span className="font-bold text-slate-700 dark:text-slate-200 tabular-nums shrink-0">
                        {fmtRp(it.subtotal)}
                      </span>
                    </div>
                  ))}

                  <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700 flex items-center justify-between">
                    <span className="text-[12px] font-bold text-slate-500 dark:text-slate-400">Total</span>
                    <span className="font-display text-[17px] font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {fmtRp(o.total)}
                    </span>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleDownloadPdf(o)}
                    className="py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 text-slate-800 dark:text-slate-100 text-[13px] font-extrabold flex items-center justify-center gap-1.5 active:scale-95 transition cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-sky-600" /> Unduh
                  </button>
                  {isPaid ? (
                    <button
                      type="button"
                      onClick={() => onOpenViewProof(o.id)}
                      className="py-3 rounded-2xl bg-sky-600 text-white text-[13px] font-extrabold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition cursor-pointer"
                    >
                      <ImageIcon className="w-4 h-4" /> Lihat Bukti
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenPayOrder(o.id)}
                      className="py-3 rounded-2xl bg-slate-900 dark:bg-sky-500 text-white text-[13px] font-extrabold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Tandai Lunas
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
