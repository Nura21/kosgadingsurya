import React from 'react';

import { ModalSheet } from '@/components/common/ModalSheet';
import { useKosan } from '@/context/KosanContext';
import { fmtRp } from '@/utils/formatters';

interface ViewProofModalProps {
  txId: string;
  onClose: () => void;
}

export const ViewProofModal: React.FC<ViewProofModalProps> = ({ txId, onClose }) => {
  const { transactions, periods } = useKosan();
  const tx = transactions.find((t) => t.id === txId);
  if (!tx) return null;

  const mLabel = periods.find((x) => x.key === tx.monthKey)?.label || tx.monthKey;

  return (
    <ModalSheet
      title={`Bukti Bayar Kamar ${tx.roomId}`}
      subtitle={`${mLabel} • Lunas`}
      subtitleClassName="text-emerald-600"
      onClose={onClose}
    >
      <div className="p-4 overflow-y-auto no-scrollbar space-y-3 text-center">
        {tx.proof ? (
          <img
            src={tx.proof}
            alt="Bukti Pembayaran"
            className="w-full max-h-80 object-contain rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50"
          />
        ) : (
          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[13px] font-semibold">
            {tx.method === 'Tunai' ? 'Pembayaran Tunai (tanpa bukti foto).' : 'Tidak ada foto bukti yang dilampirkan.'}
          </div>
        )}
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3.5 text-left text-[13px] space-y-1">
          <div className="flex justify-between">
            <span className="text-slate-500">Penghuni</span>
            <span className="font-bold text-slate-900 dark:text-white">{tx.residentName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Nominal</span>
            <span className="font-extrabold text-emerald-600 tabular-nums">{fmtRp(tx.amount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Metode &amp; Tanggal</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {tx.method || '-'} • {tx.date || '-'}
            </span>
          </div>
        </div>
      </div>
    </ModalSheet>
  );
};
