import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock, User } from 'lucide-react';
import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import logoLaundry from '@/assets/logos/logo-christ-laundry-512.png';
import logoKgs from '@/assets/logos/logo-kgs-c1-512.png';
import { InteractiveWaves } from '@/components/common/InteractiveWaves';
import type { AppModule } from '@/types/models';

const ADMIN_EMAIL = 'admin@gadingsurya.id';
const ADMIN_PASSWORD = 'gadingsurya2026';

export const LoginPage: React.FC = () => {
  const { module } = useParams<{ module: string }>();
  const navigate = useNavigate();

  const activeModule: AppModule = module === 'laundry' ? 'laundry' : 'kosan';
  const isKosan = activeModule === 'kosan';
  const modTitle = isKosan ? 'Kosan Gading Surya' : 'Christ Laundry';
  const modLogo = isKosan ? logoKgs : logoLaundry;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
      setErrorMsg('Email atau kata sandi salah.');
      return;
    }
    setErrorMsg(null);
    navigate(isKosan ? '/kosan' : '/laundry', { replace: true });
  };

  return (
    <div
      data-wave-container
      className="relative flex-1 flex flex-col px-6 pt-4 pb-24 overflow-y-auto no-scrollbar bg-white"
    >
      <InteractiveWaves mode="light" className="absolute inset-x-0 bottom-0 w-full h-24 z-0" />

      <div className="relative z-20 shrink-0">
        <button
          type="button"
          onClick={() => navigate('/hub')}
          className="inline-flex items-center gap-2 px-3 py-2.5 -ml-3 rounded-2xl text-[14px] font-bold text-slate-700 hover:bg-slate-100 active:scale-95 transition cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 pointer-events-none" />
          <span className="pointer-events-none">Kembali</span>
        </button>
      </div>

      <div className="relative z-10 flex-1 flex flex-col justify-center pt-2">
        <div className="flex justify-center mb-6">
          <img src={modLogo} alt={modTitle} className="w-44 h-44 object-contain" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-center gap-2 text-[13px] font-bold text-rose-600"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label htmlFor="loginEmail" className="block text-[12px] font-bold text-slate-600 mb-1.5">
              Email / Username
            </label>
            <div className="relative">
              <User className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="loginEmail"
                type="email"
                autoComplete="username"
                placeholder="admin@gadingsurya.id"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                required
                className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-300 text-[14.5px] font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="loginPass" className="block text-[12px] font-bold text-slate-600 mb-1.5">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="loginPass"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                required
                className="w-full pl-11 pr-12 py-3.5 rounded-2xl bg-slate-50 border border-slate-300 text-[14.5px] font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="Tampilkan kata sandi"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 p-1.5 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full mt-2 py-4 rounded-2xl bg-slate-900 text-white font-bold text-[15px] shadow-lg active:scale-[0.98] transition cursor-pointer"
          >
            Masuk
          </button>
        </form>
      </div>
    </div>
  );
};
