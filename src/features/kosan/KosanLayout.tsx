import { DoorOpen, Home, Settings } from 'lucide-react';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { AddRoomModal } from './modals/AddRoomModal';
import { InvoiceWaModal } from './modals/InvoiceWaModal';
import { PayProofModal } from './modals/PayProofModal';
import { PeriodsModal } from './modals/PeriodsModal';
import { RoomDetailModal } from './modals/RoomDetailModal';
import { RoomTypesModal } from './modals/RoomTypesModal';
import { SkSignModal } from './modals/SkSignModal';
import { SkTemplateModal } from './modals/SkTemplateModal';
import { ViewProofModal } from './modals/ViewProofModal';
import { BerandaTab } from './tabs/BerandaTab';
import { KamarTab } from './tabs/KamarTab';
import { PengaturanTab } from './tabs/PengaturanTab';

import { BackupRestoreModal } from '@/components/modals/BackupRestoreModal';
import { PaymentConfigModal } from '@/components/modals/PaymentConfigModal';
import { QrisZoomModal } from '@/components/modals/QrisZoomModal';
import { useKosan } from '@/context/KosanContext';
import { useUI } from '@/context/UIContext';

type KosanTabId = 'beranda' | 'kamar' | 'pengaturan';

type KosanModalState =
  | { type: 'roomDetail'; roomId: string }
  | { type: 'payProof'; roomId: string; returnRoomId?: string }
  | { type: 'viewProof'; txId: string; returnRoomId?: string }
  | { type: 'invoice'; roomId: string; returnRoomId?: string }
  | { type: 'skSign'; roomId: string; returnRoomId: string }
  | { type: 'periods' }
  | { type: 'addRoom' }
  | { type: 'roomTypes' }
  | { type: 'paymentConfig' }
  | { type: 'skTemplate' }
  | { type: 'backupRestore' }
  | null;

export const KosanLayout: React.FC = () => {
  const navigate = useNavigate();
  const { paymentConfig, savePaymentConfig } = useKosan();
  const { openConfirm } = useUI();

  const [activeTab, setActiveTab] = useState<KosanTabId>('beranda');
  const [modal, setModal] = useState<KosanModalState>(null);
  const [qrisZoom, setQrisZoom] = useState<{ img: string; holder: string } | null>(null);

  const tabs: { id: KosanTabId; label: string; icon: React.ReactNode }[] = [
    { id: 'beranda', label: 'Beranda', icon: <Home className="w-5 h-5" /> },
    { id: 'kamar', label: 'Kamar', icon: <DoorOpen className="w-5 h-5" /> },
    { id: 'pengaturan', label: 'Pengaturan', icon: <Settings className="w-5 h-5" /> },
  ];

  const closeOrReturn = () => {
    if (modal && 'returnRoomId' in modal && modal.returnRoomId) {
      setModal({ type: 'roomDetail', roomId: modal.returnRoomId });
    } else {
      setModal(null);
    }
  };

  const handleLogout = () => {
    openConfirm({
      title: 'Keluar dari Aplikasi?',
      desc: 'Anda akan kembali ke layar pilihan Manajemen Kosan & Manajemen Laundry.',
      okLabel: 'Ya, Keluar',
      okColor: 'bg-rose-600',
      onOk: () => {
        setModal(null);
        navigate('/hub', { replace: true });
      },
    });
  };

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden bg-[#F7F9FC] dark:bg-[#0B111E]">
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-3 pb-24">
        {activeTab === 'beranda' && (
          <BerandaTab
            onOpenRoomDetail={(roomId) => setModal({ type: 'roomDetail', roomId })}
            onOpenInvoice={(roomId) => setModal({ type: 'invoice', roomId })}
            onOpenPayProof={(roomId) => setModal({ type: 'payProof', roomId })}
          />
        )}
        {activeTab === 'kamar' && <KamarTab onOpenRoomDetail={(roomId) => setModal({ type: 'roomDetail', roomId })} />}
        {activeTab === 'pengaturan' && (
          <PengaturanTab
            onOpenPeriods={() => setModal({ type: 'periods' })}
            onOpenAddRoom={() => setModal({ type: 'addRoom' })}
            onOpenRoomTypes={() => setModal({ type: 'roomTypes' })}
            onOpenPaymentConfig={() => setModal({ type: 'paymentConfig' })}
            onOpenSkTemplate={() => setModal({ type: 'skTemplate' })}
            onOpenBackupRestore={() => setModal({ type: 'backupRestore' })}
            onLogout={handleLogout}
          />
        )}
      </div>

      {/* Bottom 3-Tab Navigation */}
      <nav className="absolute bottom-0 left-0 right-0 z-20 h-[74px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 grid grid-cols-3 px-2 shadow-[0_-6px_20px_rgba(15,23,42,0.05)]">
        {tabs.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                active
                  ? 'text-sky-600 dark:text-sky-400 font-extrabold'
                  : 'text-slate-500 dark:text-slate-400 font-semibold'
              }`}
            >
              <div
                className={`px-5 py-1.5 rounded-full transition-all duration-200 ${
                  active ? 'bg-sky-100/80 dark:bg-sky-950/80 scale-105' : ''
                }`}
              >
                {t.icon}
              </div>
              <span className="text-[11.5px] leading-none">{t.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      {modal?.type === 'roomDetail' && (
        <RoomDetailModal
          roomId={modal.roomId}
          onClose={() => setModal(null)}
          onOpenSkSign={(rid) => setModal({ type: 'skSign', roomId: rid, returnRoomId: rid })}
          onOpenInvoice={(rid) => setModal({ type: 'invoice', roomId: rid, returnRoomId: rid })}
          onOpenPayProof={(rid) => setModal({ type: 'payProof', roomId: rid, returnRoomId: rid })}
          onOpenViewProof={(txId) => setModal({ type: 'viewProof', txId, returnRoomId: modal.roomId })}
        />
      )}

      {modal?.type === 'payProof' && <PayProofModal roomId={modal.roomId} onClose={closeOrReturn} />}

      {modal?.type === 'viewProof' && <ViewProofModal txId={modal.txId} onClose={closeOrReturn} />}

      {modal?.type === 'invoice' && (
        <InvoiceWaModal
          roomId={modal.roomId}
          onZoomQris={(img, holder) => setQrisZoom({ img, holder })}
          onClose={closeOrReturn}
        />
      )}

      {modal?.type === 'skSign' && <SkSignModal roomId={modal.roomId} onClose={closeOrReturn} />}

      {modal?.type === 'periods' && <PeriodsModal onClose={() => setModal(null)} />}

      {modal?.type === 'addRoom' && <AddRoomModal onClose={() => setModal(null)} />}

      {modal?.type === 'roomTypes' && <RoomTypesModal onClose={() => setModal(null)} />}

      {modal?.type === 'paymentConfig' && (
        <PaymentConfigModal
          config={paymentConfig}
          onSave={savePaymentConfig}
          onZoomQris={(img, holder) => setQrisZoom({ img, holder })}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'skTemplate' && <SkTemplateModal onClose={() => setModal(null)} />}

      {modal?.type === 'backupRestore' && <BackupRestoreModal onClose={() => setModal(null)} />}

      {qrisZoom && (
        <QrisZoomModal qrisImage={qrisZoom.img} holderName={qrisZoom.holder} onClose={() => setQrisZoom(null)} />
      )}
    </div>
  );
};
