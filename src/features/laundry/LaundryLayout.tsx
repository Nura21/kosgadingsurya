import { Settings, Shirt } from 'lucide-react';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { AddLaundryOrderModal } from './modals/AddLaundryOrderModal';
import { LaundryPayModal } from './modals/LaundryPayModal';
import { LaundryVarsModal } from './modals/LaundryVarsModal';
import { LaundryViewProofModal } from './modals/LaundryViewProofModal';
import { LaundryPengaturanTab } from './tabs/LaundryPengaturanTab';
import { PesananTab } from './tabs/PesananTab';

import { InteractiveWaves } from '@/components/common/InteractiveWaves';
import { BackupRestoreModal } from '@/components/modals/BackupRestoreModal';
import { PaymentConfigModal } from '@/components/modals/PaymentConfigModal';
import { QrisZoomModal } from '@/components/modals/QrisZoomModal';
import { useLaundry } from '@/context/LaundryContext';
import { useUI } from '@/context/UIContext';

type LaundryTabId = 'pesanan' | 'pengaturan';

type LaundryModalState =
  | { type: 'addOrder' }
  | { type: 'vars' }
  | { type: 'paymentConfig' }
  | { type: 'backupRestore' }
  | { type: 'payOrder'; orderId: string }
  | { type: 'viewProof'; orderId: string }
  | null;

export const LaundryLayout: React.FC = () => {
  const navigate = useNavigate();
  const { darkMode, paymentConfig, savePaymentConfig } = useLaundry();
  const { openConfirm } = useUI();

  const [activeTab, setActiveTab] = useState<LaundryTabId>('pesanan');
  const [modal, setModal] = useState<LaundryModalState>(null);
  const [qrisZoom, setQrisZoom] = useState<{ img: string; holder: string } | null>(null);

  const tabs: { id: LaundryTabId; label: string; icon: React.ReactNode }[] = [
    { id: 'pesanan', label: 'Pesanan', icon: <Shirt className="w-5 h-5" /> },
    { id: 'pengaturan', label: 'Pengaturan', icon: <Settings className="w-5 h-5" /> },
  ];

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
    <div data-wave-container className="relative flex-1 flex flex-col overflow-hidden bg-[#F7F9FC] dark:bg-[#0B111E]">
      <div className="relative z-10 flex-1 overflow-y-auto no-scrollbar px-4 pt-3 pb-28">
        {activeTab === 'pesanan' ? (
          <PesananTab
            onOpenAddOrder={() => setModal({ type: 'addOrder' })}
            onOpenPayOrder={(orderId) => setModal({ type: 'payOrder', orderId })}
            onOpenViewProof={(orderId) => setModal({ type: 'viewProof', orderId })}
          />
        ) : (
          <LaundryPengaturanTab
            onOpenVars={() => setModal({ type: 'vars' })}
            onOpenPaymentConfig={() => setModal({ type: 'paymentConfig' })}
            onOpenBackupRestore={() => setModal({ type: 'backupRestore' })}
            onLogout={handleLogout}
          />
        )}
      </div>

      {/* Interactive Ocean Waves above Laundry Bottom Nav */}
      <InteractiveWaves
        mode={darkMode ? 'dark' : 'light'}
        className="absolute inset-x-0 bottom-[74px] w-full h-20 z-10"
      />

      {/* Bottom 2-Tab Navigation */}
      <nav className="absolute bottom-0 left-0 right-0 z-20 h-[74px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 grid grid-cols-2 px-4 shadow-[0_-6px_20px_rgba(15,23,42,0.05)]">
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
                className={`px-6 py-1.5 rounded-full transition-all duration-200 ${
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
      {modal?.type === 'addOrder' && <AddLaundryOrderModal onClose={() => setModal(null)} />}

      {modal?.type === 'vars' && <LaundryVarsModal onClose={() => setModal(null)} />}

      {modal?.type === 'paymentConfig' && (
        <PaymentConfigModal
          config={paymentConfig}
          isLaundry
          onSave={savePaymentConfig}
          onZoomQris={(img, holder) => setQrisZoom({ img, holder })}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'backupRestore' && <BackupRestoreModal onClose={() => setModal(null)} />}

      {modal?.type === 'payOrder' && <LaundryPayModal orderId={modal.orderId} onClose={() => setModal(null)} />}

      {modal?.type === 'viewProof' && <LaundryViewProofModal orderId={modal.orderId} onClose={() => setModal(null)} />}

      {qrisZoom && (
        <QrisZoomModal qrisImage={qrisZoom.img} holderName={qrisZoom.holder} onClose={() => setQrisZoom(null)} />
      )}
    </div>
  );
};
