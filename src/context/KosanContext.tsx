import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { kosanRepository, type KosanSnapshot } from '@/db/repositories/kosanRepository';
import { settingsRepository } from '@/db/repositories/settingsRepository';
import {
  SEED_PAYMENT_CONFIGS,
  SEED_PERIODS,
  SEED_ROOM_TYPES,
  SEED_ROOMS,
  SEED_SK_CLAUSES,
  SEED_TRANSACTIONS,
} from '@/db/seed';
import type {
  BuildingName,
  PaymentConfig,
  PaymentMethod,
  Period,
  RentTransaction,
  Room,
  RoomType,
} from '@/types/models';
import { formatIsoDate, getShortMonthLabel } from '@/utils/formatters';

interface KosanSummary {
  total: number;
  occupied: number;
  empty: number;
  totalCollected: number;
  unpaidRooms: Room[];
}

interface KosanContextValue {
  hydrated: boolean;
  darkMode: boolean;
  toggleDarkMode: () => void;

  periods: Period[];
  activePeriodKey: string;
  activePeriod: Period;
  roomTypes: RoomType[];
  rooms: Room[];
  transactions: RentTransaction[];
  skClauses: string[];
  paymentConfig: PaymentConfig;

  getRoomType: (typeId: string) => RoomType;
  getRoomById: (id: string) => Room | undefined;
  getPaidTxForRoomInMonth: (roomId: string, monthKey: string) => RentTransaction | null;
  monthSummary: KosanSummary;

  selectActivePeriod: (periodKey: string) => Period | null;
  addNewPeriod: (
    label: string,
    startDate: string,
    endDate: string,
    activate: boolean,
  ) => { label: string; generatedCount: number };
  recordRentPayment: (
    roomId: string,
    method: PaymentMethod,
    payDateIso: string,
    proof: string | null,
  ) => { undo: () => void } | null;
  revertRentPayment: (txId: string) => { undo: () => void; roomId: string } | null;
  changeRoomType: (roomId: string, typeId: string) => void;
  checkInResident: (
    roomId: string,
    payload: { name: string; phone: string; job: string; dueDay: number; paidNow: boolean; proof: string | null },
  ) => void;
  checkOutResident: (roomId: string) => { undo: () => void } | null;
  addContact: (roomId: string, name: string, relation: string, phone: string) => void;
  removeContact: (roomId: string, contactId: string) => void;
  toggleInventoryCondition: (roomId: string, itemId: string) => void;
  addInventoryItem: (roomId: string, name: string, qty: number) => void;
  removeInventoryItem: (roomId: string, itemId: string) => void;
  saveSignature: (roomId: string, signatureDataUrl: string) => void;
  resetSignature: (roomId: string) => void;
  updateRoomTypePrice: (typeId: string, price: number) => void;
  addRoomType: (name: string, price: number, desc: string) => void;
  addNewRoom: (building: BuildingName, code: string, floor: number, typeId: string) => boolean;
  addSkClause: (text: string) => void;
  removeSkClause: (index: number) => void;
  savePaymentConfig: (config: PaymentConfig) => void;
  restoreSnapshot: (data: KosanSnapshot & { paymentConfig: PaymentConfig }) => Promise<void>;
}

const KosanContext = createContext<KosanContextValue | null>(null);

export const KosanProvider: React.FC<{ dbReady: boolean; children: React.ReactNode }> = ({ dbReady, children }) => {
  const [hydrated, setHydrated] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [periods, setPeriods] = useState<Period[]>(() => SEED_PERIODS.map((p) => ({ ...p })));
  const [activePeriodKey, setActivePeriodKey] = useState<string>('2026-12');
  const [roomTypes, setRoomTypes] = useState<RoomType[]>(() =>
    SEED_ROOM_TYPES.map((rt) => ({ ...rt, defaultItems: [...rt.defaultItems] })),
  );
  const [rooms, setRooms] = useState<Room[]>(() =>
    SEED_ROOMS.map((r) => ({
      ...r,
      resident: r.resident ? { ...r.resident } : null,
      contacts: r.contacts.map((c) => ({ ...c })),
      inventory: r.inventory.map((i) => ({ ...i })),
    })),
  );
  const [transactions, setTransactions] = useState<RentTransaction[]>(() => SEED_TRANSACTIONS.map((t) => ({ ...t })));
  const [skClauses, setSkClauses] = useState<string[]>(() => [...SEED_SK_CLAUSES]);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>(() => ({ ...SEED_PAYMENT_CONFIGS.kosan }));

  // Keep latest snapshot ref for fallback sync
  const snapshotRef = useRef<KosanSnapshot>({
    periods,
    activePeriodKey,
    roomTypes,
    rooms,
    transactions,
    skClauses,
  });

  useEffect(() => {
    snapshotRef.current = { periods, activePeriodKey, roomTypes, rooms, transactions, skClauses };
    if (hydrated) {
      kosanRepository.syncFallback(snapshotRef.current);
    }
  }, [hydrated, periods, activePeriodKey, roomTypes, rooms, transactions, skClauses]);

  useEffect(() => {
    if (!dbReady) return;
    let active = true;
    (async () => {
      const [snap, dm, payCfg] = await Promise.all([
        kosanRepository.loadAll(),
        settingsRepository.getSetting('kosan_dark_mode', 'false'),
        settingsRepository.getPaymentConfig('kosan'),
      ]);
      if (!active) return;
      setPeriods(snap.periods);
      setActivePeriodKey(snap.activePeriodKey);
      setRoomTypes(snap.roomTypes);
      setRooms(snap.rooms);
      setTransactions(snap.transactions);
      setSkClauses(snap.skClauses);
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
      void settingsRepository.setSetting('kosan_dark_mode', String(next));
      return next;
    });
  }, []);

  const activePeriod = useMemo(
    () => periods.find((p) => p.key === activePeriodKey) ?? periods[0],
    [periods, activePeriodKey],
  );

  const getRoomType = useCallback(
    (typeId: string) => roomTypes.find((t) => t.id === typeId) ?? roomTypes[0],
    [roomTypes],
  );

  const getRoomById = useCallback((id: string) => rooms.find((r) => r.id === id), [rooms]);

  const getPaidTxForRoomInMonth = useCallback(
    (roomId: string, monthKey: string) =>
      transactions.find((t) => t.roomId === roomId && t.monthKey === monthKey && t.status === 'Lunas') ?? null,
    [transactions],
  );

  const monthSummary = useMemo<KosanSummary>(() => {
    const mk = activePeriod.key;
    const occupiedRooms = rooms.filter((r) => r.occupied);
    const emptyRooms = rooms.filter((r) => !r.occupied);
    const monthTxs = transactions.filter((t) => t.monthKey === mk && t.status === 'Lunas');
    const totalCollected = monthTxs.reduce((sum, t) => sum + t.amount, 0);
    const unpaidRooms = occupiedRooms.filter((r) => !getPaidTxForRoomInMonth(r.id, mk));
    return {
      total: rooms.length,
      occupied: occupiedRooms.length,
      empty: emptyRooms.length,
      totalCollected,
      unpaidRooms,
    };
  }, [activePeriod.key, rooms, transactions, getPaidTxForRoomInMonth]);

  const selectActivePeriod = useCallback(
    (periodKey: string): Period | null => {
      const found = periods.find((p) => p.key === periodKey);
      if (!found) return null;
      setActivePeriodKey(periodKey);
      setPeriods((prev) => prev.map((p) => ({ ...p, isActive: p.key === periodKey })));
      void kosanRepository.setActivePeriod(periodKey);
      void settingsRepository.setSetting('active_period_key', periodKey);
      return found;
    },
    [periods],
  );

  const addNewPeriod = useCallback(
    (label: string, startDate: string, endDate: string, activate: boolean) => {
      const key = 'p_' + Date.now();
      const short = getShortMonthLabel(startDate);
      const newPeriod: Period = { key, label, short, startDate, endDate, isActive: activate };

      setPeriods((prev) => [...prev.map((p) => (activate ? { ...p, isActive: false } : p)), newPeriod]);
      if (activate) {
        setActivePeriodKey(key);
        void settingsRepository.setSetting('active_period_key', key);
      }
      void kosanRepository.insertPeriod(newPeriod);

      const newTxs: RentTransaction[] = [];
      rooms.forEach((r) => {
        if (!r.occupied || !r.resident) return;
        const exists = transactions.some((t) => t.roomId === r.id && t.monthKey === key);
        if (!exists) {
          const rt = getRoomType(r.typeId);
          const tx: RentTransaction = {
            id: `tx_${Date.now()}_${r.id}`,
            monthKey: key,
            roomId: r.id,
            residentName: r.resident.name,
            amount: rt.price,
            status: 'Belum Bayar',
            method: null,
            date: null,
            proof: null,
          };
          newTxs.push(tx);
          void kosanRepository.upsertTransaction(tx);
        }
      });

      if (newTxs.length > 0) {
        setTransactions((prev) => [...newTxs, ...prev]);
      }

      return { label, generatedCount: newTxs.length };
    },
    [rooms, transactions, getRoomType],
  );

  const recordRentPayment = useCallback(
    (roomId: string, method: PaymentMethod, payDateIso: string, proof: string | null) => {
      const r = rooms.find((x) => x.id === roomId);
      if (!r || !r.resident) return null;
      const rt = getRoomType(r.typeId);
      const mk = activePeriod.key;
      const formattedDate = formatIsoDate(payDateIso);
      const existingUnpaid = transactions.find(
        (t) => t.roomId === r.id && t.monthKey === mk && t.status === 'Belum Bayar',
      );

      if (existingUnpaid) {
        const prevSnapshot = { ...existingUnpaid };
        const updated: RentTransaction = {
          ...existingUnpaid,
          status: 'Lunas',
          amount: rt.price,
          method,
          date: formattedDate,
          proof,
        };
        setTransactions((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        void kosanRepository.upsertTransaction(updated);
        return {
          undo: () => {
            setTransactions((prev) => prev.map((t) => (t.id === prevSnapshot.id ? prevSnapshot : t)));
            void kosanRepository.upsertTransaction(prevSnapshot);
          },
        };
      }

      const newTx: RentTransaction = {
        id: 'tx_' + Date.now(),
        monthKey: mk,
        roomId: r.id,
        residentName: r.resident.name,
        amount: rt.price,
        status: 'Lunas',
        method,
        date: formattedDate,
        proof,
      };
      setTransactions((prev) => [newTx, ...prev]);
      void kosanRepository.upsertTransaction(newTx);
      return {
        undo: () => {
          setTransactions((prev) => prev.filter((t) => t.id !== newTx.id));
          void kosanRepository.deleteTransaction(newTx.id);
        },
      };
    },
    [rooms, getRoomType, activePeriod.key, transactions],
  );

  const revertRentPayment = useCallback(
    (txId: string) => {
      const tx = transactions.find((t) => t.id === txId);
      if (!tx) return null;
      const backup = { ...tx };
      const reverted: RentTransaction = {
        ...tx,
        status: 'Belum Bayar',
        method: null,
        date: null,
        proof: null,
      };
      setTransactions((prev) => prev.map((t) => (t.id === txId ? reverted : t)));
      void kosanRepository.upsertTransaction(reverted);
      return {
        roomId: tx.roomId,
        undo: () => {
          setTransactions((prev) => prev.map((t) => (t.id === backup.id ? backup : t)));
          void kosanRepository.upsertTransaction(backup);
        },
      };
    },
    [transactions],
  );

  const changeRoomType = useCallback((roomId: string, typeId: string) => {
    setRooms((prev) =>
      prev.map((r) => {
        if (r.id !== roomId) return r;
        const updated = { ...r, typeId };
        void kosanRepository.upsertRoom(updated);
        return updated;
      }),
    );
  }, []);

  const checkInResident = useCallback(
    (
      roomId: string,
      payload: { name: string; phone: string; job: string; dueDay: number; paidNow: boolean; proof: string | null },
    ) => {
      const target = rooms.find((r) => r.id === roomId);
      if (!target) return;

      const updatedRoom: Room = {
        ...target,
        occupied: true,
        dueDay: payload.dueDay || 5,
        resident: {
          name: payload.name,
          phone: payload.phone || '08120000000',
          job: payload.job || 'Penghuni Kos',
          checkIn: formatIsoDate(new Date().toISOString().slice(0, 10)),
        },
        skSigned: false,
        skSignedAt: null,
        skSignatureData: null,
      };

      setRooms((prev) => prev.map((r) => (r.id === roomId ? updatedRoom : r)));
      void kosanRepository.upsertRoom(updatedRoom);

      if (payload.paidNow) {
        const rt = getRoomType(target.typeId);
        const newTx: RentTransaction = {
          id: 'tx_' + Date.now(),
          monthKey: activePeriod.key,
          roomId,
          residentName: payload.name,
          amount: rt.price,
          status: 'Lunas',
          method: 'Transfer',
          date: formatIsoDate(new Date().toISOString().slice(0, 10)),
          proof: payload.proof,
        };
        setTransactions((prev) => [newTx, ...prev]);
        void kosanRepository.upsertTransaction(newTx);
      }
    },
    [rooms, getRoomType, activePeriod.key],
  );

  const checkOutResident = useCallback(
    (roomId: string) => {
      const target = rooms.find((r) => r.id === roomId);
      if (!target || !target.resident) return null;
      const backup: Room = JSON.parse(JSON.stringify(target)) as Room;
      const cleared: Room = {
        ...target,
        occupied: false,
        resident: null,
        contacts: [],
        skSigned: false,
        skSignedAt: null,
        skSignatureData: null,
      };
      setRooms((prev) => prev.map((r) => (r.id === roomId ? cleared : r)));
      void kosanRepository.upsertRoom(cleared);
      void kosanRepository.deleteContactsForRoom(roomId);

      return {
        undo: () => {
          setRooms((prev) => prev.map((r) => (r.id === roomId ? backup : r)));
          void kosanRepository.upsertRoom(backup);
          backup.contacts.forEach((c) => {
            void kosanRepository.upsertContact(roomId, c);
          });
        },
      };
    },
    [rooms],
  );

  const addContact = useCallback((roomId: string, name: string, relation: string, phone: string) => {
    const contact = { id: 'c_' + Date.now(), name, relation, phone };
    setRooms((prev) => prev.map((r) => (r.id === roomId ? { ...r, contacts: [...r.contacts, contact] } : r)));
    void kosanRepository.upsertContact(roomId, contact);
  }, []);

  const removeContact = useCallback((roomId: string, contactId: string) => {
    setRooms((prev) =>
      prev.map((r) => (r.id === roomId ? { ...r, contacts: r.contacts.filter((c) => c.id !== contactId) } : r)),
    );
    void kosanRepository.deleteContact(contactId);
  }, []);

  const toggleInventoryCondition = useCallback((roomId: string, itemId: string) => {
    setRooms((prev) =>
      prev.map((r) => {
        if (r.id !== roomId) return r;
        const inventory = r.inventory.map((item) => {
          if (item.id !== itemId) return item;
          const updated = {
            ...item,
            condition: item.condition === 'Baik' ? ('Perlu Dicek' as const) : ('Baik' as const),
          };
          void kosanRepository.upsertInventoryItem(roomId, updated);
          return updated;
        });
        return { ...r, inventory };
      }),
    );
  }, []);

  const addInventoryItem = useCallback((roomId: string, name: string, qty: number) => {
    const item = { id: 'inv_' + Date.now(), name, qty: Math.max(1, qty), condition: 'Baik' as const };
    setRooms((prev) => prev.map((r) => (r.id === roomId ? { ...r, inventory: [...r.inventory, item] } : r)));
    void kosanRepository.upsertInventoryItem(roomId, item);
  }, []);

  const removeInventoryItem = useCallback((roomId: string, itemId: string) => {
    setRooms((prev) =>
      prev.map((r) => (r.id === roomId ? { ...r, inventory: r.inventory.filter((i) => i.id !== itemId) } : r)),
    );
    void kosanRepository.deleteInventoryItem(itemId);
  }, []);

  const saveSignature = useCallback((roomId: string, signatureDataUrl: string) => {
    const signedAt = formatIsoDate(new Date().toISOString().slice(0, 10));
    setRooms((prev) =>
      prev.map((r) => {
        if (r.id !== roomId) return r;
        const updated: Room = { ...r, skSigned: true, skSignedAt: signedAt, skSignatureData: signatureDataUrl };
        void kosanRepository.upsertRoom(updated);
        return updated;
      }),
    );
  }, []);

  const resetSignature = useCallback((roomId: string) => {
    setRooms((prev) =>
      prev.map((r) => {
        if (r.id !== roomId) return r;
        const updated: Room = { ...r, skSigned: false, skSignedAt: null, skSignatureData: null };
        void kosanRepository.upsertRoom(updated);
        return updated;
      }),
    );
  }, []);

  const updateRoomTypePrice = useCallback((typeId: string, price: number) => {
    setRoomTypes((prev) =>
      prev.map((rt) => {
        if (rt.id !== typeId) return rt;
        const updated = { ...rt, price };
        void kosanRepository.upsertRoomType(updated);
        return updated;
      }),
    );
  }, []);

  const addRoomType = useCallback((name: string, price: number, desc: string) => {
    const newRt: RoomType = {
      id: 'rt_' + Date.now(),
      name,
      price,
      desc: desc || 'Fasilitas Standar Kosan',
      defaultItems: ['Kasur', 'Lemari', 'Meja & Kursi'],
    };
    setRoomTypes((prev) => [...prev, newRt]);
    void kosanRepository.upsertRoomType(newRt);
  }, []);

  const addNewRoom = useCallback(
    (building: BuildingName, code: string, floor: number, typeId: string): boolean => {
      const cleanCode = code.trim().toUpperCase();
      if (!cleanCode || rooms.some((r) => r.id === cleanCode)) return false;
      const rt = getRoomType(typeId);
      const now = Date.now();
      const newRoom: Room = {
        id: cleanCode,
        building,
        floor,
        typeId,
        occupied: false,
        dueDay: 5,
        resident: null,
        contacts: [],
        inventory: rt.defaultItems.map((name, idx) => ({
          id: `ni_${now}_${idx}`,
          name,
          qty: 1,
          condition: 'Baik',
        })),
        skSigned: false,
        skSignedAt: null,
        skSignatureData: null,
      };
      setRooms((prev) => [...prev, newRoom]);
      void kosanRepository.upsertRoom(newRoom);
      newRoom.inventory.forEach((item) => {
        void kosanRepository.upsertInventoryItem(newRoom.id, item);
      });
      return true;
    },
    [rooms, getRoomType],
  );

  const addSkClause = useCallback((text: string) => {
    setSkClauses((prev) => {
      const next = [...prev, text];
      void kosanRepository.replaceAgreementClauses(next);
      return next;
    });
  }, []);

  const removeSkClause = useCallback((index: number) => {
    setSkClauses((prev) => {
      const next = prev.filter((_, i) => i !== index);
      void kosanRepository.replaceAgreementClauses(next);
      return next;
    });
  }, []);

  const savePaymentConfig = useCallback((config: PaymentConfig) => {
    const normalized: PaymentConfig = { ...config, module: 'kosan' };
    setPaymentConfig(normalized);
    void settingsRepository.savePaymentConfig(normalized);
  }, []);

  const restoreSnapshot = useCallback(async (data: KosanSnapshot & { paymentConfig: PaymentConfig }) => {
    const activeKey = data.activePeriodKey || data.periods[0]?.key || '2026-12';
    const normalizedPeriods = data.periods.map((p) => ({ ...p, isActive: p.key === activeKey }));
    const normalizedPayment: PaymentConfig = { ...data.paymentConfig, module: 'kosan' };
    const snap: KosanSnapshot = {
      periods: normalizedPeriods,
      activePeriodKey: activeKey,
      roomTypes: data.roomTypes,
      rooms: data.rooms,
      transactions: data.transactions,
      skClauses: data.skClauses,
    };

    setPeriods(snap.periods);
    setActivePeriodKey(snap.activePeriodKey);
    setRoomTypes(snap.roomTypes);
    setRooms(snap.rooms);
    setTransactions(snap.transactions);
    setSkClauses(snap.skClauses);
    setPaymentConfig(normalizedPayment);

    await kosanRepository.restoreAll(snap);
    await settingsRepository.savePaymentConfig(normalizedPayment);
    await settingsRepository.setSetting('active_period_key', snap.activePeriodKey);
  }, []);

  return (
    <KosanContext.Provider
      value={{
        hydrated,
        darkMode,
        toggleDarkMode,
        periods,
        activePeriodKey,
        activePeriod,
        roomTypes,
        rooms,
        transactions,
        skClauses,
        paymentConfig,
        getRoomType,
        getRoomById,
        getPaidTxForRoomInMonth,
        monthSummary,
        selectActivePeriod,
        addNewPeriod,
        recordRentPayment,
        revertRentPayment,
        changeRoomType,
        checkInResident,
        checkOutResident,
        addContact,
        removeContact,
        toggleInventoryCondition,
        addInventoryItem,
        removeInventoryItem,
        saveSignature,
        resetSignature,
        updateRoomTypePrice,
        addRoomType,
        addNewRoom,
        addSkClause,
        removeSkClause,
        savePaymentConfig,
        restoreSnapshot,
      }}
    >
      {children}
    </KosanContext.Provider>
  );
};

export function useKosan(): KosanContextValue {
  const ctx = useContext(KosanContext);
  if (!ctx) throw new Error('useKosan must be used within KosanProvider');
  return ctx;
}
