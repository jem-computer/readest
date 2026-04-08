'use client';

import React, { createContext, useContext, useMemo } from 'react';
import { SyncClient } from '@/libs/sync';
import { useSettingsStore } from '@/store/settingsStore';

interface SyncContextType {
  syncClient: SyncClient;
}

const SyncContext = createContext<SyncContextType>({ syncClient: new SyncClient() });

export const SyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const customSyncServerUrl = useSettingsStore((s) => s.settings.customSyncServerUrl);
  const syncClient = useMemo(() => new SyncClient(customSyncServerUrl), [customSyncServerUrl]);

  return <SyncContext.Provider value={{ syncClient }}>{children}</SyncContext.Provider>;
};

export const useSyncContext = () => useContext(SyncContext);
