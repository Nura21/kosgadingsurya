import React, { createContext, useCallback, useContext, useRef, useState } from 'react';

import type { ConfirmDialogState, PickerOption } from '@/types/models';

export interface ToastState {
  message: string;
  onUndo?: () => void;
}

export interface PickerState {
  title: string;
  options: PickerOption[];
  selectedValue: string;
  onSelect: (value: string) => void;
}

interface UIContextValue {
  toast: ToastState | null;
  confirmBox: ConfirmDialogState | null;
  pickerBox: PickerState | null;
  showToast: (message: string, onUndo?: () => void) => void;
  dismissToast: () => void;
  openConfirm: (cfg: ConfirmDialogState) => void;
  closeConfirm: () => void;
  openPicker: (
    title: string,
    options: PickerOption[],
    selectedValue: string,
    onSelect: (value: string) => void,
  ) => void;
  closePicker: () => void;
}

const UIContext = createContext<UIContextValue | null>(null);

export const UIProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<ToastState | null>(null);
  const [confirmBox, setConfirmBox] = useState<ConfirmDialogState | null>(null);
  const [pickerBox, setPickerBox] = useState<PickerState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((message: string, onUndo?: () => void) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, onUndo });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5000);
  }, []);

  const openConfirm = useCallback((cfg: ConfirmDialogState) => {
    setConfirmBox(cfg);
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmBox(null);
  }, []);

  const openPicker = useCallback(
    (title: string, options: PickerOption[], selectedValue: string, onSelect: (value: string) => void) => {
      setPickerBox({ title, options, selectedValue, onSelect });
    },
    [],
  );

  const closePicker = useCallback(() => {
    setPickerBox(null);
  }, []);

  return (
    <UIContext.Provider
      value={{
        toast,
        confirmBox,
        pickerBox,
        showToast,
        dismissToast,
        openConfirm,
        closeConfirm,
        openPicker,
        closePicker,
      }}
    >
      {children}
    </UIContext.Provider>
  );
};

export function useUI(): UIContextValue {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI must be used within UIProvider');
  return ctx;
}
