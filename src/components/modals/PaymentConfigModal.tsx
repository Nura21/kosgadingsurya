import { Maximize2, Pencil, QrCode, Trash2, Upload } from 'lucide-react';
import React, { useState } from 'react';

import { ModalSheet } from '@/components/common/ModalSheet';
import { useUI } from '@/context/UIContext';
import { DEFAULT_QRIS_IMAGE } from '@/db/seed';
import { readFileAsDataUrl } from '@/services/imageService';
import { extractCleanQrFromDataUrl } from '@/services/qrisService';
import type { PaymentConfig } from '@/types/models';

interface PaymentConfigModalProps {
  config: PaymentConfig;
  isLaundry?: boolean;
  onSave: (config: PaymentConfig) => void;
  onZoomQris: (qrisImage: string, holder: string) => void;
  onClose: () => void;
}

export const PaymentConfigModal: React.FC<PaymentConfigModalProps> = ({
  config,
  isLaundry = false,
  onSave,
  onZoomQris,
  onClose,
}) => {
  const { showToast } = useUI();
  const [bankName, setBankName] = useState(config.bankName);
  const [accountNumber, setAccountNumber] = useState(config.accountNumber);
  const [accountHolder, setAccountHolder] = useState(config.accountHolder);
  const [qrisImage, setQrisImage] = useState<string | null>(config.qrisImage);

  const handleUploadQris = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rawUrl = await readFileAsDataUrl(file);
      const res = await extractCleanQrFromDataUrl(rawUrl);
      setQrisImage(res.dataUrl);
      showToast(res.extracted ? 'Kode QRIS diekstrak & dirapikan' : 'Gambar QRIS dipasang');
    } catch {
      showToast('Gagal membaca file QRIS');
    }
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      module: config.module,
      bankName: bankName.trim(),
      accountNumber: accountNumber.trim(),
      accountHolder: accountHolder.trim() || (isLaundry ? 'Christ Laundry' : 'Kosan Gading Surya'),
      qrisImage,
    });
    showToast('Rekening & QRIS tersimpan');
    onClose();
  };

  return (
    <ModalSheet title="Rekening & QRIS" onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-4 overflow-y-auto no-scrollbar space-y-3.5">
        <div>
          <label className="block text-[11.5px] font-bold text-slate-500 uppercase tracking-wider mb-1">
            Nama Bank {isLaundry && <span className="normal-case font-semibold text-slate-400">(Opsional)</span>}
          </label>
          <input
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            placeholder={isLaundry ? 'Kosongkan jika hanya QRIS' : 'Contoh: BCA'}
            className="w-full px-3.5 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[14px] font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <div>
          <label className="block text-[11.5px] font-bold text-slate-500 uppercase tracking-wider mb-1">
            Nomor Rekening {isLaundry && <span className="normal-case font-semibold text-slate-400">(Opsional)</span>}
          </label>
          <input
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            placeholder={isLaundry ? 'Opsional' : 'Nomor rekening'}
            className="w-full px-3.5 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[14px] font-bold tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <div>
          <label className="block text-[11.5px] font-bold text-slate-500 uppercase tracking-wider mb-1">
            Atas Nama
          </label>
          <input
            value={accountHolder}
            onChange={(e) => setAccountHolder(e.target.value)}
            required
            className="w-full px-3.5 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[14px] font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <div>
          <label className="block text-[11.5px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
            Gambar QRIS
          </label>
          {qrisImage ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-3 space-y-2.5">
              <button
                type="button"
                onClick={() => onZoomQris(qrisImage, accountHolder)}
                className="w-full block rounded-xl overflow-hidden bg-white p-2 border border-slate-200 active:scale-[0.98] transition cursor-pointer"
              >
                <img src={qrisImage} alt="QRIS" className="max-h-40 mx-auto object-contain rounded-lg" />
                <div className="mt-1.5 text-[11px] font-bold text-sky-600 flex items-center justify-center gap-1">
                  <Maximize2 className="w-3.5 h-3.5" /> Ketuk untuk perbesar QRIS
                </div>
              </button>
              <div className="grid grid-cols-2 gap-2">
                <label className="py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[12px] font-bold text-center cursor-pointer flex items-center justify-center gap-1.5">
                  <Pencil className="w-3.5 h-3.5" /> Ganti
                  <input type="file" accept="image/*" onChange={handleUploadQris} className="hidden" />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setQrisImage(null);
                    showToast('Gambar QRIS dihapus');
                  }}
                  className="py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 text-[12px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Hapus
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <label className="py-3.5 px-3 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[12px] font-bold text-center cursor-pointer flex flex-col items-center gap-1">
                <Upload className="w-5 h-5 text-sky-600" />
                <span>Upload QRIS</span>
                <input type="file" accept="image/*" onChange={handleUploadQris} className="hidden" />
              </label>
              <button
                type="button"
                onClick={() => {
                  setQrisImage(DEFAULT_QRIS_IMAGE);
                  showToast('QRIS default dipasang');
                }}
                className="py-3.5 px-3 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-[12px] font-bold flex flex-col items-center justify-center gap-1 cursor-pointer"
              >
                <QrCode className="w-5 h-5" />
                <span>Contoh QRIS</span>
              </button>
            </div>
          )}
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
