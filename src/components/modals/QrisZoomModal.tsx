import React from 'react';

import { ModalSheet } from '@/components/common/ModalSheet';

interface QrisZoomModalProps {
  qrisImage: string | null;
  holderName: string;
  onClose: () => void;
}

export const QrisZoomModal: React.FC<QrisZoomModalProps> = ({ qrisImage, holderName, onClose }) => (
  <ModalSheet title={`QRIS ${holderName}`} onClose={onClose}>
    <div className="p-5 text-center space-y-3 overflow-y-auto no-scrollbar">
      {qrisImage ? (
        <img
          src={qrisImage}
          alt="QRIS Full"
          className="w-full max-h-[420px] object-contain rounded-2xl border border-slate-200 bg-white p-2 shadow-sm"
        />
      ) : (
        <div className="p-8 text-slate-400 text-[13px]">Belum ada gambar QRIS.</div>
      )}
      <button
        type="button"
        onClick={onClose}
        className="w-full py-3 rounded-2xl bg-slate-900 dark:bg-sky-500 text-white font-bold text-[13.5px] cursor-pointer"
      >
        Tutup
      </button>
    </div>
  </ModalSheet>
);
