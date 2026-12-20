import React from 'react';

import { useUI } from '@/context/UIContext';

export const ConfirmDialog: React.FC = () => {
  const { confirmBox, closeConfirm } = useUI();
  if (!confirmBox) return null;

  return (
    <div className="fixed inset-0 z-[55] flex justify-center items-center">
      <div className="w-full max-w-[430px] h-full flex items-center justify-center p-5 bg-slate-950/60 backdrop-blur-[2px]">
        <div className="anim-fade-up w-full max-w-[330px] rounded-[26px] bg-white dark:bg-slate-900 p-5 shadow-2xl border border-slate-200 dark:border-slate-800">
          <h3 className="font-display text-[17px] font-extrabold text-slate-900 dark:text-white leading-snug">
            {confirmBox.title}
          </h3>
          <p className="mt-2 text-[13.5px] text-slate-600 dark:text-slate-300 leading-relaxed">{confirmBox.desc}</p>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={closeConfirm}
              className="py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-[13.5px] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                const fn = confirmBox.onOk;
                closeConfirm();
                fn();
              }}
              className={`py-3 rounded-2xl ${confirmBox.okColor} text-white font-bold text-[13.5px] shadow-md cursor-pointer`}
            >
              {confirmBox.okLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
