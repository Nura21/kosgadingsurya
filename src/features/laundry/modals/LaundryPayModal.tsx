import { Upload } from 'lucide-react';
import React, { useState } from 'react';

import { ModalSheet } from '@/components/common/ModalSheet';
import { useKosan } from '@/context/KosanContext';
import { useLaundry } from '@/context/LaundryContext';
import { useUI } from '@/context/UIContext';
import { readAndCompressImage } from '@/services/imageService';
import type { PaymentMethod } from '@/types/models';
import { fmtRp, getTodayIso } from '@/utils/formatters';

interface LaundryPayModalProps {
  orderId: string;
  onClose: () => void;
}

const METHODS: PaymentMethod[] = ['QRIS', 'Transfer', 'Tunai'];

export const LaundryPayModal: React.FC<LaundryPayModalProps> = ({ orderId, onClose }) => {
  const { getRoomById } = useKosan();
  const { orders, markOrderPaid } = useLaundry();
  const { showToast } = useUI();

  const order = orders.find((x) => x.id === orderId);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('QRIS');
  const [payDate, setPayDate] = useState(getTodayIso());
  const [proofDraft, setProofDraft] = useState<string | null>(null);

  if (!order) return null;
  const rm = getRoomById(order.roomId);
  const rName = rm?.resident?.name || order.residentName || 'Penghuni';

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImage(file);
      setProofDraft(dataUrl);
    } catch {
      showToast('Gagal memuat bukti pembayaran');
    }
    e.target.value = '';
  };

  const handleSave = () => {
    markOrderPaid(order.id, payMethod, payDate, proofDraft);
    onClose();
    showToast(`Pesanan ${order.id} ditandai Lunas`);
  };

  return (
    <ModalSheet title="Tandai Lunas" onClose={onClose}>
      <div className="p-4 overflow-y-auto no-scrollbar space-y-4">
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3.5 flex items-center justify-between">
          <div>
            <div className="font-extrabold text-[14.5px] text-slate-900 dark:text-white">
              {rName} (Kamar {order.roomId})
            </div>
            <div className="text-[12px] text-slate-500">
              {order.id} • {order.items.length} item
            </div>
          </div>
          <div className="font-display text-[17px] font-extrabold text-sky-600 tabular-nums">{fmtRp(order.total)}</div>
        </div>

        <div>
          <label className="block text-[12px] font-extrabold text-slate-600 dark:text-slate-300 mb-1.5">
            Tanggal Bayar
          </label>
          <input
            type="date"
            value={payDate}
            onChange={(e) => setPayDate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[13.5px] font-bold text-slate-900 dark:text-white"
          />
        </div>

        <div>
          <div className="text-[12px] font-extrabold text-slate-600 dark:text-slate-300 mb-2">Cara Bayar</div>
          <div className="grid grid-cols-3 gap-2">
            {METHODS.map((pm) => (
              <button
                key={pm}
                type="button"
                onClick={() => setPayMethod(pm)}
                className={`py-2.5 rounded-xl text-[12px] font-bold border transition cursor-pointer ${
                  payMethod === pm
                    ? 'bg-slate-900 dark:bg-sky-500 text-white border-transparent'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {pm}
              </button>
            ))}
          </div>
        </div>

        {/* Tunai saves directly without proof upload; QRIS/Transfer shows single clean upload box */}
        {payMethod !== 'Tunai' && (
          <div>
            <div className="text-[12px] font-extrabold text-slate-600 dark:text-slate-300 mb-2">Bukti Pembayaran</div>
            {proofDraft ? (
              <div className="rounded-2xl border border-emerald-300 bg-slate-50 dark:bg-slate-800 p-2 text-center">
                <img src={proofDraft} alt="Bukti Bayar" className="max-h-44 mx-auto rounded-xl object-contain" />
                <button
                  type="button"
                  onClick={() => setProofDraft(null)}
                  className="mt-2 text-[12px] font-bold text-rose-500 cursor-pointer"
                >
                  Ganti / Hapus Bukti
                </button>
              </div>
            ) : (
              <label className="py-4 px-3 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[12.5px] font-bold text-center cursor-pointer flex flex-col items-center gap-1.5 hover:border-sky-400 transition">
                <Upload className="w-5 h-5 text-sky-600" />
                <span>Upload Bukti {payMethod}</span>
                <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
              </label>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={handleSave}
          className="w-full py-3.5 rounded-2xl bg-emerald-600 text-white font-extrabold text-[14.5px] shadow-md active:scale-[0.98] transition cursor-pointer"
        >
          Simpan
        </button>
      </div>
    </ModalSheet>
  );
};
