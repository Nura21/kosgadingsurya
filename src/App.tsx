import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { IonApp, setupIonicReact } from '@ionic/react';
import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';

import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PickerSheet } from '@/components/common/PickerSheet';
import { ToastBanner } from '@/components/common/ToastBanner';
import { AppProviders } from '@/context/AppProviders';
import { useKosan } from '@/context/KosanContext';
import { useLaundry } from '@/context/LaundryContext';
import { HubPage } from '@/features/entry/HubPage';
import { LoginPage } from '@/features/entry/LoginPage';
import { SplashPage } from '@/features/entry/SplashPage';
import { KosanLayout } from '@/features/kosan/KosanLayout';
import { LaundryLayout } from '@/features/laundry/LaundryLayout';

/* Core Ionic CSS (loaded before Tailwind so utility classes take precedence) */
import '@ionic/react/css/core.css';

/* Design Tokens & Tailwind Global Styles */
import './theme/variables.css';
import './theme/global.css';

setupIonicReact({
  mode: 'ios',
  animated: false,
});

const AppShell: React.FC = () => {
  const location = useLocation();
  const kosan = useKosan();
  const laundry = useLaundry();

  const isDark =
    (location.pathname.startsWith('/kosan') && kosan.darkMode) ||
    (location.pathname.startsWith('/laundry') && laundry.darkMode);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);

    if (Capacitor.isNativePlatform()) {
      void StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(() => undefined);
    }
  }, [isDark]);

  return (
    <div className="app-shell-stage">
      <div className="app-viewport">
        <Routes>
          <Route path="/splash" element={<SplashPage />} />
          <Route path="/hub" element={<HubPage />} />
          <Route path="/login/:module" element={<LoginPage />} />
          <Route path="/kosan" element={<KosanLayout />} />
          <Route path="/laundry" element={<LaundryLayout />} />
          <Route path="/" element={<Navigate to="/splash" replace />} />
          <Route path="*" element={<Navigate to="/splash" replace />} />
        </Routes>
      </div>

      <PickerSheet />
      <ConfirmDialog />
      <ToastBanner />
    </div>
  );
};

const App: React.FC = () => (
  <IonApp>
    <AppProviders>
      <BrowserRouter
        basename={import.meta.env.BASE_URL}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppShell />
      </BrowserRouter>
    </AppProviders>
  </IonApp>
);

export default App;
