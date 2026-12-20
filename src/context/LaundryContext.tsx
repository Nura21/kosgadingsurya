import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

import { laundryRepository, type LaundrySnapshot } from '@/db/repositories/laundryRepository';
import { settingsRepository } from '@/db/repositories/settingsRepository';
import { SEED_LAUNDRY_ORDERS, SEED_LAUNDRY_SATUAN, SEED_LAUNDRY_VARS, SEED_PAYMENT_CONFIGS } from '@/db/seed';
import type {
  LaundryCategory,
  LaundryOrder,
  LaundryOrderItem,
  LaundrySatuanItem,
  LaundryServiceVar,
  PaymentConfig,
  PaymentMethod,
} from '@/types/models';
import { formatIsoDate } from '@/utils/formatters';

interface LaundryContextValue {
  hydrated: boolean;
  darkMode: boolean;
  toggleDarkMode: () => void;

  filterMonth: string;
  filterYear: string;
  setFilterMonth: (month: string) => void;
  setFilterYear: (year: string) => void;

  varsKiloan: LaundryServiceVar[];
  varsSatuan: LaundryServiceVar[];
  satuanItems: LaundrySatuanItem[];
  orders: LaundryOrder[];
  paymentConfig: PaymentConfig;

  updateServiceVarPrice: (category: LaundryCategory, id: string, price: number) => void;
  addServiceVar: (category: LaundryCategory, name: string, price: number, unit: string) => void;
  deleteServiceVar: (category: LaundryCategory, id: string) => void;

  updateSatuanItemPrice: (id: string, price: number) => void;
  addSatuanItem: (name: string, price: number, unit: string) => void;
  deleteSatuanItem: (id: string) => void;

  createOrder: (roomId: string, residentName: string, items: Omit<LaundryOrderItem, 'id'>[]) => LaundryOrder;
  markOrderPaid: (orderId: string, method: PaymentMethod, payDateIso: string, proof: string | null) => void;
  revertOrderPaid: (orderId: string) => void;
  savePaymentConfig: (config: PaymentConfig) => void;
  restoreSnapshot: (data: LaundrySnapshot & { paymentConfig: PaymentConfig }) => Promise<void>;
}

const LaundryContext = createContext<LaundryContextValue | null>(null);

export const LaundryProvider: React.FC<{ dbReady: boolean; children: React.ReactNode }> = ({ dbReady, children }) => {
  const [hydrated, setHydrated] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [filterMonth, setFilterMonth] = useState('12');
  const [filterYear, setFilterYear] = useState('2026');

  const [varsKiloan, setVarsKiloan] = useState<LaundryServiceVar[]>(() =>
    SEED_LAUNDRY_VARS.filter((v) => v.category === 'kiloan').map((v) => ({ ...v })),
  );
  const [varsSatuan, setVarsSatuan] = useState<LaundryServiceVar[]>(() =>
    SEED_LAUNDRY_VARS.filter((v) => v.category === 'satuan').map((v) => ({ ...v })),
  );
  const [satuanItems, setSatuanItems] = useState<LaundrySatuanItem[]>(() => SEED_LAUNDRY_SATUAN.map((s) => ({ ...s })));
  const [orders, setOrders] = useState<LaundryOrder[]>(() => SEED_LAUNDRY_ORDERS.map((o) => ({ ...o })));
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>(() => ({ ...SEED_PAYMENT_CONFIGS.laundry }));

  const snapshotRef = useRef<LaundrySnapshot>({ varsKiloan, varsSatuan, satuanItems, orders });
  useEffect(() => {
    snapshotRef.current = { varsKiloan, varsSatuan, satuanItems, orders };
    if (hydrated) {
      laundryRepository.syncFallback(snapshotRef.current);
    }
  }, [hydrated, varsKiloan, varsSatuan, satuanItems, orders]);

  useEffect(() => {
    if (!dbReady) return;
    let active = true;
    (async () => {
      const [snap, dm, payCfg] = await Promise.all([
        laundryRepository.loadAll(),
        settingsRepository.getSetting('laundry_dark_mode', 'false'),
        settingsRepository.getPaymentConfig('laundry'),
      ]);
      if (!active) return;
      setVarsKiloan(snap.varsKiloan);
      setVarsSatuan(snap.varsSatuan);
      setSatuanItems(snap.satuanItems);
      setOrders(snap.orders);
      setDarkMode(dm === 'true');
      setPaymentConfig(payCfg);
      setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, [dbReady]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => {
      const next = !prev;
      void settingsRepository.setSetting('laundry_dark_mode', String(next));
      return next;
    });
  }, []);

  const updateServiceVarPrice = useCallback((category: LaundryCategory, id: string, price: number) => {
    const updater = (list: LaundryServiceVar[]) =>
      list.map((v) => {
        if (v.id !== id) return v;
        const updated = { ...v, price };
        void laundryRepository.upsertServiceVar(updated);
        return updated;
      });
    if (category === 'kiloan') setVarsKiloan(updater);
    else setVarsSatuan(updater);
  }, []);

  const addServiceVar = useCallback((category: LaundryCategory, name: string, price: number, unit: string) => {
    const item: LaundryServiceVar = {
      id: `${category === 'kiloan' ? 'lvk' : 'lvs'}_${Date.now()}`,
      category,
      name,
      price,
      unit: unit || (category === 'kiloan' ? 'kg' : 'pcs'),
    };
    if (category === 'kiloan') setVarsKiloan((prev) => [...prev, item]);
    else setVarsSatuan((prev) => [...prev, item]);
    void laundryRepository.upsertServiceVar(item);
  }, []);

  const deleteServiceVar = useCallback((category: LaundryCategory, id: string) => {
    if (category === 'kiloan') setVarsKiloan((prev) => prev.filter((v) => v.id !== id));
    else setVarsSatuan((prev) => prev.filter((v) => v.id !== id));
    void laundryRepository.deleteServiceVar(id);
  }, []);

  const updateSatuanItemPrice = useCallback((id: string, price: number) => {
    setSatuanItems((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const updated = { ...s, price };
        void laundryRepository.upsertSatuanItem(updated);
        return updated;
      }),
    );
  }, []);

  const addSatuanItem = useCallback((name: string, price: number, unit: string) => {
    const item: LaundrySatuanItem = {
      id: 'ls_' + Date.now(),
      name,
      price,
      unit: unit || 'pcs',
    };
    setSatuanItems((prev) => [...prev, item]);
    void laundryRepository.upsertSatuanItem(item);
  }, []);

  const deleteSatuanItem = useCallback((id: string) => {
    setSatuanItems((prev) => prev.filter((s) => s.id !== id));
    void laundryRepository.deleteSatuanItem(id);
  }, []);

  const createOrder = useCallback(
    (roomId: string, residentName: string, items: Omit<LaundryOrderItem, 'id'>[]): LaundryOrder => {
      const orderId = `CL-${100 + orders.length + 1}`;
      const builtItems: LaundryOrderItem[] = items.map((it, idx) => ({
        ...it,
        id: `loi_${Date.now()}_${idx}`,
      }));
      const total = builtItems.reduce((sum, x) => sum + x.subtotal, 0);
      const order: LaundryOrder = {
        id: orderId,
        roomId,
        residentName,
        items: builtItems,
        total,
        status: 'Belum Bayar',
        payMethod: null,
        paidDate: null,
        proof: null,
        month: filterMonth === 'ALL' ? '12' : filterMonth,
        year: filterYear || '2026',
        createdAt: new Date().toISOString(),
      };
      setOrders((prev) => [order, ...prev]);
      void laundryRepository.insertOrder(order);
      return order;
    },
    [orders.length, filterMonth, filterYear],
  );

  const markOrderPaid = useCallback(
    (orderId: string, method: PaymentMethod, payDateIso: string, proof: string | null) => {
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== orderId) return o;
          const updated: LaundryOrder = {
            ...o,
            status: 'Lunas',
            payMethod: method,
            paidDate: formatIsoDate(payDateIso),
            proof: method === 'Tunai' ? null : proof,
          };
          void laundryRepository.updateOrderPayment(updated);
          return updated;
        }),
      );
    },
    [],
  );

  const revertOrderPaid = useCallback((orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const updated: LaundryOrder = {
          ...o,
          status: 'Belum Bayar',
          payMethod: null,
          paidDate: null,
          proof: null,
        };
        void laundryRepository.updateOrderPayment(updated);
        return updated;
      }),
    );
  }, []);

  const savePaymentConfig = useCallback((config: PaymentConfig) => {
    const normalized: PaymentConfig = { ...config, module: 'laundry' };
    setPaymentConfig(normalized);
    void settingsRepository.savePaymentConfig(normalized);
  }, []);

  const restoreSnapshot = useCallback(async (data: LaundrySnapshot & { paymentConfig: PaymentConfig }) => {
    const normalizedPayment: PaymentConfig = { ...data.paymentConfig, module: 'laundry' };
    const snap: LaundrySnapshot = {
      varsKiloan: data.varsKiloan,
      varsSatuan: data.varsSatuan,
      satuanItems: data.satuanItems,
      orders: data.orders,
    };

    setVarsKiloan(snap.varsKiloan);
    setVarsSatuan(snap.varsSatuan);
    setSatuanItems(snap.satuanItems);
    setOrders(snap.orders);
    setPaymentConfig(normalizedPayment);

    await laundryRepository.restoreAll(snap);
    await settingsRepository.savePaymentConfig(normalizedPayment);
  }, []);

  return (
    <LaundryContext.Provider
      value={{
        hydrated,
        darkMode,
        toggleDarkMode,
        filterMonth,
        filterYear,
        setFilterMonth,
        setFilterYear,
        varsKiloan,
        varsSatuan,
        satuanItems,
        orders,
        paymentConfig,
        updateServiceVarPrice,
        addServiceVar,
        deleteServiceVar,
        updateSatuanItemPrice,
        addSatuanItem,
        deleteSatuanItem,
        createOrder,
        markOrderPaid,
        revertOrderPaid,
        savePaymentConfig,
        restoreSnapshot,
      }}
    >
      {children}
    </LaundryContext.Provider>
  );
};

export function useLaundry(): LaundryContextValue {
  const ctx = useContext(LaundryContext);
  if (!ctx) throw new Error('useLaundry must be used within LaundryProvider');
  return ctx;
}
