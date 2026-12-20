import { ChevronRight } from 'lucide-react';
import React from 'react';
import { useNavigate } from 'react-router-dom';

import logoLaundry from '@/assets/logos/logo-christ-laundry-256.png';
import logoKgs from '@/assets/logos/logo-kgs-c1-256.png';
import { InteractiveWaves } from '@/components/common/InteractiveWaves';

export const HubPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div
      data-wave-container
      className="relative flex-1 flex flex-col items-center justify-center px-6 py-8 bg-[#F7F9FC] overflow-hidden"
    >
      <InteractiveWaves mode="light" className="absolute inset-x-0 bottom-0 w-full h-28 z-0" />

      <div className="relative z-10 w-full space-y-4 -mt-6">
        <button
          type="button"
          onClick={() => navigate('/login/kosan')}
          className="w-full group flex items-center justify-between gap-4 px-5 py-5 rounded-[24px] bg-white border border-slate-200/90 hover:border-sky-500 shadow-[0_6px_22px_rgba(15,23,42,0.05)] transition active:scale-[0.985] cursor-pointer"
        >
          <div className="flex items-center gap-4">
            <img src={logoKgs} alt="Manajemen Kosan" className="w-14 h-14 object-contain shrink-0" />
            <span className="font-display text-[16.5px] font-extrabold text-slate-900 tracking-tight text-left whitespace-nowrap">
              Manajemen Kosan
            </span>
          </div>
          <div className="w-10 h-10 rounded-full bg-slate-100 group-hover:bg-sky-500 group-hover:text-white flex items-center justify-center text-slate-500 transition shrink-0">
            <ChevronRight className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/login/laundry')}
          className="w-full group flex items-center justify-between gap-4 px-5 py-5 rounded-[24px] bg-white border border-slate-200/90 hover:border-sky-500 shadow-[0_6px_22px_rgba(15,23,42,0.05)] transition active:scale-[0.985] cursor-pointer"
        >
          <div className="flex items-center gap-4">
            <img src={logoLaundry} alt="Manajemen Laundry" className="w-14 h-14 object-contain shrink-0" />
            <span className="font-display text-[16.5px] font-extrabold text-slate-900 tracking-tight text-left whitespace-nowrap">
              Manajemen Laundry
            </span>
          </div>
          <div className="w-10 h-10 rounded-full bg-slate-100 group-hover:bg-sky-500 group-hover:text-white flex items-center justify-center text-slate-500 transition shrink-0">
            <ChevronRight className="w-5 h-5" />
          </div>
        </button>
      </div>
    </div>
  );
};
