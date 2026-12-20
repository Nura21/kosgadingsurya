import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import logoKgs from '@/assets/logos/logo-kgs-c1-512.png';
import { InteractiveWaves } from '@/components/common/InteractiveWaves';

export const SplashPage: React.FC = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      navigate('/hub', { replace: true });
    }, 1850);
    return () => window.clearTimeout(timer);
  }, [navigate]);

  return (
    <div
      onClick={() => navigate('/hub', { replace: true })}
      data-wave-container
      className="relative flex-1 flex items-center justify-center bg-white cursor-pointer select-none px-6 overflow-hidden"
    >
      <img
        src={logoKgs}
        alt="Kosan Gading Surya"
        className="anim-logo-pop relative z-10 w-64 h-64 object-contain -mt-10 pointer-events-none"
      />
      <InteractiveWaves mode="light" className="absolute inset-x-0 bottom-0 w-full h-32 z-0" />
    </div>
  );
};
