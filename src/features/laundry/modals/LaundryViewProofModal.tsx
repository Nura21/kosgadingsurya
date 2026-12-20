import { RotateCcw } from 'lucide-react';
import React from 'react';

import { ModalSheet } from '@/components/common/ModalSheet';
import { useKosan } from '@/context/KosanContext';
import { useLaundry } from '@/context/LaundryContext';
import { useUI } from '@/context/UIContext';
import { fmtRp } from '@/utils/formatters';

interface LaundryViewProofModalProps {
  orderId: string;
  onClose: () => void;
}

export const LaundryViewProofModal: React.FC<LaundryViewProofModalProps> = ({ orderId, onClose }) => {
  const { getRoomById } = useKosan();
  const { orders, revertOrderPaid } = useLaundry();
  const { openConfirm, showToast } = useUI();

  const order = orders.find((x) => x.id === orderId);
  if (!order) return null;

  const rm = getRoomById(order.roomId);
  const rName = rm?.resident?.name || order.residentName || 'Penghuni';

  const handleRevert = () => {
    onClose();
    openConfirm({
      title: `Ubah ${order.id} ke Belum Bayar?`,
      desc: `Status pembayaran kamar ${order.roomId} akan dikembalikan ke Belum Bayar.`,
      okLabel: 'Ya, Ubah',
      okColor: 'bg-amber-600',
      onOk: () => {
        revertOrderPaid(order.id);
        showToast(`Pesanan ${order.id} diubah ke Belum Bayar`);
      },
    });
  };

  return (
    <ModalSheet
      title={`Bukti Bayar Kamar ${order.roomId}`}
      subtitle={`${order.id} • Lunas`}
      subtitleClassName="text-emerald-600"
      onClose={onClose}
    >
      <div className="p-4 overflow-y-auto no-scrollbar space-y-3 text-center">
        {order.proof ? (
          <img
            src={order.proof}
            alt="Bukti Pembayaran"
            className="w-full max-h-80 object-contain rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50"
          />
        ) : (
          <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-800 text-slate-400 text-[13px]">
            {order.payMethod === 'Tunai'
              ? 'Pembayaran Tunai (tanpa bukti foto).'
              : 'Tidak ada foto bukti yang dilampirkan.'}
          </div>
        )}
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3.5 text-left text-[13px] space-y-1">
          <div className="flex justify-between">
            <span className="text-slate-500">Pelanggan</span>
            <span className="font-bold text-slate-900 dark:text-white">{rName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Nominal</span>
            <span className="font-extrabold text-emerald-600 tabular-nums">{fmtRp(order.total)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Metode &amp; Tanggal</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {order.payMethod || '-'} • {order.paidDate || '-'}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleRevert}
          className="w-full py-3 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold text-[13px] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" /> Ubah ke Belum Bayar
        </button>
      </div>
    </ModalSheet>
  );
};
