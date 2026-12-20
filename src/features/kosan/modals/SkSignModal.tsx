import { Printer } from 'lucide-react';
import React, { useEffect, useRef } from 'react';

import { ModalSheet } from '@/components/common/ModalSheet';
import { useKosan } from '@/context/KosanContext';
import { useUI } from '@/context/UIContext';
import { fmtRp } from '@/utils/formatters';

interface SkSignModalProps {
  roomId: string;
  onClose: () => void;
}

export const SkSignModal: React.FC<SkSignModalProps> = ({ roomId, onClose }) => {
  const { getRoomById, getRoomType, skClauses, saveSignature, resetSignature } = useKosan();
  const { showToast } = useUI();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const hasInkRef = useRef(false);

  const room = getRoomById(roomId);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || room?.skSignatureData) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    hasInkRef.current = false;

    const getPos = (e: MouseEvent | TouchEvent) => {
      const rect = canvas.getBoundingClientRect();
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
      return {
        x: (clientX - rect.left) * (canvas.width / rect.width),
        y: (clientY - rect.top) * (canvas.height / rect.height),
      };
    };

    const start = (e: MouseEvent | TouchEvent) => {
      e.preventDefault();
      drawingRef.current = true;
      hasInkRef.current = true;
      const p = getPos(e);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
    };

    const move = (e: MouseEvent | TouchEvent) => {
      if (!drawingRef.current) return;
      e.preventDefault();
      const p = getPos(e);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    };

    const end = () => {
      drawingRef.current = false;
    };

    canvas.addEventListener('mousedown', start);
    canvas.addEventListener('mousemove', move);
    window.addEventListener('mouseup', end);
    canvas.addEventListener('touchstart', start, { passive: false });
    canvas.addEventListener('touchmove', move, { passive: false });
    canvas.addEventListener('touchend', end);

    return () => {
      canvas.removeEventListener('mousedown', start);
      canvas.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', end);
      canvas.removeEventListener('touchstart', start);
      canvas.removeEventListener('touchmove', move);
      canvas.removeEventListener('touchend', end);
    };
  }, [room?.skSignatureData]);

  if (!room || !room.resident) return null;
  const rt = getRoomType(room.typeId);

  const handleClear = () => {
    const c = canvasRef.current;
    if (c) {
      c.getContext('2d')?.clearRect(0, 0, c.width, c.height);
      hasInkRef.current = false;
    }
  };

  const handleSave = () => {
    const c = canvasRef.current;
    if (!c || !hasInkRef.current) {
      showToast('Tanda tangan dulu di kotak putih');
      return;
    }
    saveSignature(room.id, c.toDataURL('image/png'));
    showToast(`Surat Perjanjian Kamar ${room.id} tersimpan`);
  };

  return (
    <ModalSheet title="Surat Perjanjian" onClose={onClose}>
      <div id="printSkArea" className="p-4 overflow-y-auto no-scrollbar space-y-3 text-[13px]">
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3.5 space-y-1 text-slate-900 dark:text-white">
          <div>
            <strong>Penghuni:</strong> {room.resident.name} (Kamar {room.id})
          </div>
          <div>
            <strong>Jenis Kamar:</strong> {rt.name} ({fmtRp(rt.price)}/bln)
          </div>
        </div>

        <ol className="list-decimal pl-5 space-y-2 text-[12.5px] text-slate-700 dark:text-slate-300 leading-relaxed">
          {skClauses.map((c, idx) => (
            <li key={idx}>{c}</li>
          ))}
        </ol>

        <div className="pt-2">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[12px] font-extrabold text-slate-600 dark:text-slate-300">Tanda Tangan Penghuni</span>
            {!room.skSignatureData && (
              <button
                type="button"
                onClick={handleClear}
                className="text-[12px] font-bold text-rose-500 cursor-pointer"
              >
                Hapus
              </button>
            )}
          </div>

          {room.skSignatureData ? (
            <div className="rounded-2xl border border-emerald-300 bg-white p-2 text-center">
              <img src={room.skSignatureData} alt="Tanda tangan" className="h-24 mx-auto object-contain" />
              <div className="text-[11px] text-emerald-700 font-bold mt-1">Ditandatangani: {room.skSignedAt}</div>
            </div>
          ) : (
            <>
              <div className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white overflow-hidden">
                <canvas ref={canvasRef} width={320} height={115} className="sig-canvas w-full h-[115px] block" />
              </div>
              <p className="text-[11.5px] text-slate-400 mt-1">
                Tanda tangan langsung dengan jari di kotak putih di atas.
              </p>
            </>
          )}
        </div>

        <div className="flex gap-2.5 pt-1">
          {!room.skSignatureData ? (
            <button
              type="button"
              onClick={handleSave}
              className="flex-1 py-3.5 rounded-2xl bg-sky-600 text-white font-extrabold text-[13.5px] cursor-pointer"
            >
              Simpan Tanda Tangan
            </button>
          ) : (
            <button
              type="button"
              onClick={() => resetSignature(room.id)}
              className="flex-1 py-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-[13px] cursor-pointer"
            >
              Ulangi TTD
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-3.5 rounded-2xl bg-slate-900 dark:bg-slate-700 text-white font-bold text-[13px] flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Cetak
          </button>
        </div>
      </div>
    </ModalSheet>
  );
};
