import { MessageCircle } from 'lucide-react';
import React from 'react';

import { ModalSheet } from '@/components/common/ModalSheet';
import { useKosan } from '@/context/KosanContext';
import { useUI } from '@/context/UIContext';
import { copyToClipboard, fmtRp, toWaNumber } from '@/utils/formatters';

interface InvoiceWaModalProps {
  roomId: string;
  onZoomQris: (qrisImage: string, holder: string) => void;
  onClose: () => void;
}

export const InvoiceWaModal: React.FC<InvoiceWaModalProps> = ({ roomId, onZoomQris, onClose }) => {
  const { getRoomById, getRoomType, activePeriod, paymentConfig, getPaidTxForRoomInMonth } = useKosan();
  const { showToast } = useUI();

  const room = getRoomById(roomId);
  if (!room || !room.resident) return null;

  const rt = getRoomType(room.typeId);
  const paidTx = getPaidTxForRoomInMonth(room.id, activePeriod.key);

  const rawMsg = `Halo Kak ${room.resident.name}, ini tagihan sewa *Kosan Gading Surya* bulan *${activePeriod.label}*:\n\n• Kamar: *${room.id}* (${rt.name})\n• Nominal: *${fmtRp(rt.price)}*\n• Jatuh Tempo: *Tgl ${room.dueDay} ${activePeriod.short}*\n\nPembayaran bisa melalui:\n1. *Transfer ${paymentConfig.bankName}*: ${paymentConfig.accountNumber} a.n. ${paymentConfig.accountHolder}\n2. *QRIS Kosan Gading Surya*\n\nJika sudah transfer mohon kirim bukti bayarnya ya Kak. Terima kasih!`;
  const plainMsg = rawMsg.replace(/\*/g, '');
  const waHref = `https://wa.me/${toWaNumber(room.resident.phone)}?text=${encodeURIComponent(rawMsg)}`;

  return (
    <ModalSheet title="Kirim Tagihan WA" onClose={onClose}>
      <div className="p-4 overflow-y-auto no-scrollbar space-y-3.5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-950">
          <div
            className="p-3.5 text-white flex items-center justify-between"
            style={{ background: 'linear-gradient(135deg, #081B33 0%, #0C4A6E 100%)' }}
          >
            <div className="font-display font-extrabold text-[14px]">Kosan Gading Surya</div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                paidTx ? 'bg-emerald-400/20 text-emerald-300' : 'bg-amber-400/20 text-amber-300'
              }`}
            >
              {paidTx ? 'LUNAS' : 'BELUM BAYAR'}
            </span>
          </div>
          <div className="p-4 space-y-2 text-[13px]">
            <div className="flex justify-between">
              <span className="text-slate-500">Penghuni</span>
              <span className="font-extrabold text-slate-900 dark:text-white">
                {room.resident.name} ({room.id})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Periode</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{activePeriod.label}</span>
            </div>
            <div className="pt-2 border-t border-dashed border-slate-200 dark:border-slate-700 flex justify-between items-center">
              <span className="font-bold text-slate-700 dark:text-slate-300">Total Tagihan</span>
              <span className="font-display text-[18px] font-extrabold text-sky-600 tabular-nums">
                {fmtRp(rt.price)}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 flex flex-col justify-between">
            <div>
              <div className="text-[10.5px] font-extrabold uppercase text-slate-400">Transfer Bank</div>
              <div className="mt-1 font-extrabold text-[13.5px] text-slate-900 dark:text-white">
                {paymentConfig.bankName || '-'}
              </div>
              <div className="text-[13px] font-extrabold text-sky-600 tabular-nums mt-0.5">
                {paymentConfig.accountNumber || '-'}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">a.n. {paymentConfig.accountHolder}</div>
            </div>
            <button
              type="button"
              onClick={async () => {
                const ok = await copyToClipboard(paymentConfig.accountNumber);
                showToast(ok ? 'Nomor rekening disalin' : 'Gagal menyalin');
              }}
              className="mt-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11.5px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Salin Rekening
            </button>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 flex flex-col items-center text-center">
            <div className="text-[10.5px] font-extrabold uppercase text-slate-400 mb-1.5">Scan QRIS</div>
            {paymentConfig.qrisImage ? (
              <button
                type="button"
                onClick={() => onZoomQris(paymentConfig.qrisImage!, paymentConfig.accountHolder)}
                className="block cursor-pointer"
              >
                <img
                  src={paymentConfig.qrisImage}
                  alt="QRIS"
                  className="w-20 h-20 rounded-lg bg-white p-1 border border-slate-200 object-contain"
                />
              </button>
            ) : (
              <div className="w-20 h-20 rounded-lg bg-white p-1 border border-slate-200 flex items-center justify-center text-[10px] text-slate-400">
                Belum ada QRIS
              </div>
            )}
            <div className="text-[10px] text-slate-500 mt-1">{paymentConfig.accountHolder}</div>
          </div>
        </div>

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={async () => {
              const ok = await copyToClipboard(plainMsg);
              showToast(ok ? 'Pesan tagihan disalin' : 'Gagal menyalin');
            }}
            className="flex-1 py-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-[13px] cursor-pointer"
          >
            Salin Pesan
          </button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-[1.5] py-3.5 rounded-2xl bg-emerald-600 text-white font-extrabold text-[13.5px] flex items-center justify-center gap-1.5 shadow-md"
          >
            <MessageCircle className="w-4 h-4" /> Buka WhatsApp
          </a>
        </div>
      </div>
    </ModalSheet>
  );
};
