import { Camera, FileCheck } from 'lucide-react';
import React, { useState } from 'react';

import { ModalSheet } from '@/components/common/ModalSheet';
import { useKosan } from '@/context/KosanContext';
import { useUI } from '@/context/UIContext';
import { makeSampleProofSvg } from '@/db/seed';
import { readAndCompressImage } from '@/services/imageService';
import type { PaymentMethod } from '@/types/models';
import { fmtRp, formatIsoDate } from '@/utils/formatters';

interface PayProofModalProps {
  roomId: string;
  onClose: () => void;
}

const METHODS: PaymentMethod[] = ['QRIS', 'Transfer', 'Tunai'];

export const PayProofModal: React.FC<PayProofModalProps> = ({ roomId, onClose }) => {
  const { getRoomById, getRoomType, activePeriod, recordRentPayment } = useKosan();
  const { showToast } = useUI();

  const room = getRoomById(roomId);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('QRIS');
  const [payDate, setPayDate] = useState(activePeriod.startDate || '2026-12-20');
  const [proofDraft, setProofDraft] = useState<string | null>(null);

  if (!room || !room.resident) return null;
  const rt = getRoomType(room.typeId);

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
    const res = recordRentPayment(room.id, payMethod, payDate, proofDraft);
    onClose();
    if (res) {
      showToast(`Pembayaran Kamar ${room.id} tersimpan`, res.undo);
    }
  };

  return (
    <ModalSheet title="Catat Pembayaran" onClose={onClose}>
      <div className="p-4 overflow-y-auto no-scrollbar space-y-4">
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-3.5 flex items-center justify-between">
          <div>
            <div className="font-extrabold text-[14.5px] text-slate-900 dark:text-white">
              {room.resident.name} ({room.id})
            </div>
            <div className="text-[12px] text-slate-500">Sewa {activePeriod.label}</div>
          </div>
          <div className="font-display text-[17px] font-extrabold text-sky-600 tabular-nums">{fmtRp(rt.price)}</div>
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

        <div>
          <div className="text-[12px] font-extrabold text-slate-600 dark:text-slate-300 mb-2">
            Bukti Pembayaran (Foto / Struk WA)
          </div>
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
            <div className="grid grid-cols-2 gap-2.5">
              <label className="py-3.5 px-3 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[12.5px] font-bold text-center cursor-pointer flex flex-col items-center gap-1">
                <Camera className="w-5 h-5 text-sky-600" />
                <span>Pilih Foto Bukti</span>
                <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
              </label>
              <button
                type="button"
                onClick={() =>
                  setProofDraft(
                    makeSampleProofSvg(
                      room.id,
                      room.resident?.name || 'Penghuni',
                      fmtRp(rt.price),
                      payMethod,
                      formatIsoDate(payDate),
                    ),
                  )
                }
                className="py-3.5 px-3 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-[12.5px] font-bold flex flex-col items-center justify-center gap-1 cursor-pointer"
              >
                <FileCheck className="w-5 h-5" />
                <span>Contoh Struk</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="w-full py-3.5 rounded-2xl bg-emerald-600 text-white font-extrabold text-[14.5px] shadow-md active:scale-[0.98] transition cursor-pointer"
        >
          Simpan &amp; Tandai Lunas
        </button>
      </div>
    </ModalSheet>
  );
};
