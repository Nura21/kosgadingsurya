import { CheckCircle2, ChevronRight, DoorOpen, Home, MessageCircle, Wallet } from 'lucide-react';
import React from 'react';

import { ThemeToggleButton } from '@/components/common/ThemeToggleButton';
import { useKosan } from '@/context/KosanContext';
import { fmtRp } from '@/utils/formatters';

interface BerandaTabProps {
  onOpenRoomDetail: (roomId: string) => void;
  onOpenInvoice: (roomId: string) => void;
  onOpenPayProof: (roomId: string) => void;
}

export const BerandaTab: React.FC<BerandaTabProps> = ({ onOpenRoomDetail, onOpenInvoice, onOpenPayProof }) => {
  const { darkMode, toggleDarkMode, monthSummary, getRoomType } = useKosan();
  const isNight = darkMode;

  return (
    <div>
      {/* Header */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <h1 className="font-display text-[21px] font-extrabold text-slate-900 dark:text-white leading-tight">
          Manajemen Kosan
        </h1>
        <ThemeToggleButton isDark={darkMode} onToggle={toggleDarkMode} />
      </div>

      {/* Hero Card Sewa Terkumpul */}
      <div
        className="rounded-[26px] p-5 text-white relative overflow-hidden shadow-[0_14px_30px_-8px_rgba(12,74,110,0.45)]"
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
              className="pointer-events-none absolute top-3 right-3.5 w-16 h-16 text-amber-300/25 anim-sun"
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

        <svg
          className="pointer-events-none absolute -right-6 -bottom-3 w-56 h-24 text-sky-300/[0.14] anim-wave"
          viewBox="0 0 240 100"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
        >
          <path d="M0 52 Q 40 22, 80 52 T 160 52 T 240 52" />
          <path d="M0 70 Q 40 40, 80 70 T 160 70 T 240 70" />
          <path d="M0 88 Q 40 58, 80 88 T 160 88 T 240 88" />
        </svg>

        <div className="relative z-10">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-xs border border-white/10 text-[11px] font-bold text-amber-200">
            <Wallet className="w-3.5 h-3.5 text-amber-300" />
            <span>Sewa Terkumpul</span>
          </div>
          <div className="mt-2.5 font-display text-[30px] font-extrabold tracking-tight tabular-nums leading-none">
            {fmtRp(monthSummary.totalCollected)}
          </div>

          <div className="mt-4 pt-3.5 border-t border-white/12 grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-white/[0.08] border border-white/10 px-2.5 py-2 flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-sky-400/20 text-sky-200 flex items-center justify-center shrink-0">
                <Home className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-[12.5px] font-extrabold leading-none tabular-nums">
                  {monthSummary.occupied}/{monthSummary.total}
                </div>
                <div className="text-[10px] text-sky-200/80 mt-0.5">Terisi</div>
              </div>
            </div>

            <div className="rounded-2xl bg-white/[0.08] border border-white/10 px-2.5 py-2 flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-emerald-400/20 text-emerald-300 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-[12.5px] font-extrabold leading-none tabular-nums">
                  {monthSummary.occupied - monthSummary.unpaidRooms.length}
                </div>
                <div className="text-[10px] text-sky-200/80 mt-0.5">Lunas</div>
              </div>
            </div>

            <div className="rounded-2xl bg-white/[0.08] border border-white/10 px-2.5 py-2 flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
                <DoorOpen className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-[12.5px] font-extrabold leading-none tabular-nums">{monthSummary.empty}</div>
                <div className="text-[10px] text-sky-200/80 mt-0.5">Kosong</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Unpaid Rooms */}
      <div className="mt-5 mb-2.5 flex items-center justify-between">
        <h2 className="font-display text-[15px] font-extrabold text-slate-900 dark:text-white">
          Belum Bayar ({monthSummary.unpaidRooms.length})
        </h2>
      </div>

      <div className="space-y-3">
        {monthSummary.unpaidRooms.length === 0 ? (
          <div className="rounded-[22px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center mb-2.5">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="font-display font-extrabold text-[15px] text-slate-900 dark:text-white">
              Semua Sudah Lunas
            </div>
            <p className="text-[13px] text-slate-500 mt-1">Cek riwayat &amp; bukti bayar langsung di Detail Kamar.</p>
          </div>
        ) : (
          monthSummary.unpaidRooms.map((r) => {
            const rt = getRoomType(r.typeId);
            return (
              <div
                key={r.id}
                className="rounded-[22px] bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 shadow-[0_3px_12px_rgba(15,23,42,0.04)]"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-display font-extrabold text-[16px] flex items-center justify-center shrink-0">
                      {r.id}
                    </div>
                    <div className="min-w-0">
                      <div className="font-extrabold text-[15px] text-slate-900 dark:text-white truncate">
                        {r.resident?.name}
                      </div>
                      <div className="text-[12.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {rt.name} • Tempo tgl {r.dueDay}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenRoomDetail(r.id)}
                    className="shrink-0 inline-flex items-center gap-0.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-[12px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Detail <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between bg-slate-50 dark:bg-slate-800/70 rounded-xl px-3.5 py-2.5">
                  <span className="text-[12px] font-semibold text-slate-500 dark:text-slate-400">Tagihan Sewa</span>
                  <span className="font-display text-[16px] font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {fmtRp(rt.price)}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenInvoice(r.id)}
                    className="py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[13px] flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" /> Tagih WA
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPayProof(r.id)}
                    className="py-3 rounded-2xl bg-slate-900 dark:bg-sky-500 text-white font-bold text-[13px] flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Sudah Bayar
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
