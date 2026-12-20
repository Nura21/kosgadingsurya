import React, { useEffect, useState } from 'react';

import { KosanProvider } from './KosanContext';
import { LaundryProvider } from './LaundryContext';
import { UIProvider } from './UIContext';

import { dbService } from '@/db/database';

export const AppProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    dbService.init().finally(() => {
      if (mounted) setDbReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <UIProvider>
      <KosanProvider dbReady={dbReady}>
        <LaundryProvider dbReady={dbReady}>{children}</LaundryProvider>
      </KosanProvider>
    </UIProvider>
  );
};
