import React, { useEffect, useRef } from 'react';

export type WaveMode = 'light' | 'dark' | 'hero-day' | 'hero-night';

interface InteractiveWavesProps {
  mode: WaveMode;
  className?: string;
}

const PALETTES: Record<WaveMode, [string, string, string]> = {
  light: ['rgba(56, 189, 248, 0.16)', 'rgba(14, 165, 233, 0.22)', 'rgba(2, 132, 199, 0.28)'],
  dark: ['rgba(56, 189, 248, 0.14)', 'rgba(14, 165, 233, 0.22)', 'rgba(56, 189, 248, 0.28)'],
  'hero-day': ['rgba(125, 211, 252, 0.12)', 'rgba(56, 189, 248, 0.16)', 'rgba(186, 230, 253, 0.14)'],
  'hero-night': ['rgba(56, 189, 248, 0.18)', 'rgba(125, 211, 252, 0.22)', 'rgba(186, 230, 253, 0.18)'],
};

export const InteractiveWaves: React.FC<InteractiveWavesProps> = ({ mode, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return;
    }
    if (!ctx) return;

    const container = canvas.closest('[data-wave-container]') || canvas.parentElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = canvas.clientWidth || 360;
    let H = canvas.clientHeight || 96;

    const resize = () => {
      W = canvas.clientWidth || 360;
      H = canvas.clientHeight || 96;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const N = 40;
    const disp = new Float32Array(N);
    const vel = new Float32Array(N);
    const isFast = mode === 'dark' || mode === 'hero-night';
    const tension = isFast ? 0.032 : 0.022;
    const damp = 0.042;
    const spread = 0.18;
    const colors = PALETTES[mode];

    let lastX: number | null = null;
    const splashAt = (clientX: number, clientY: number, strength: number) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      if (clientY < rect.top - 48 || clientY > rect.bottom + 24) return;
      const relX = (clientX - rect.left) / rect.width;
      if (relX < -0.05 || relX > 1.05) return;
      const idx = Math.max(0, Math.min(N - 1, Math.round(relX * (N - 1))));
      for (let k = -2; k <= 2; k++) {
        const j = idx + k;
        if (j >= 0 && j < N) {
          const falloff = 1 - Math.abs(k) * 0.28;
          vel[j] += strength * falloff;
        }
      }
    };

    const onPointerDown = (e: Event) => {
      const pe = e as PointerEvent;
      lastX = pe.clientX;
      splashAt(pe.clientX, pe.clientY, 6.5);
    };

    const onPointerMove = (e: Event) => {
      const pe = e as PointerEvent;
      const dx = lastX !== null ? Math.abs(pe.clientX - lastX) : 6;
      lastX = pe.clientX;
      const boost = Math.min(5.5, 1.8 + dx * 0.16);
      splashAt(pe.clientX, pe.clientY, boost);
    };

    if (container) {
      container.addEventListener('pointerdown', onPointerDown, { passive: true });
      container.addEventListener('pointermove', onPointerMove, { passive: true });
    }
    window.addEventListener('resize', resize);

    let rafId = 0;
    let t = Math.random() * 10;

    const layers = [
      { baseRatio: 0.44, amp: isFast ? 6.5 : 4.2, freq: 0.24, speed: 0.85, dispScale: 0.55, color: colors[0] },
      { baseRatio: 0.57, amp: isFast ? 5.8 : 3.6, freq: 0.3, speed: -1.1, dispScale: 0.8, color: colors[1] },
      { baseRatio: 0.69, amp: isFast ? 5.2 : 3.2, freq: 0.26, speed: 1.35, dispScale: 1.0, color: colors[2] },
    ];

    const step = () => {
      t += isFast ? 0.068 : 0.032;

      for (let i = 0; i < N; i++) {
        const acc = -tension * disp[i] - damp * vel[i];
        vel[i] += acc;
        disp[i] += vel[i];
        if (disp[i] > 22) disp[i] = 22;
        if (disp[i] < -22) disp[i] = -22;
      }

      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < N; i++) {
          if (i > 0) vel[i - 1] += spread * (disp[i] - disp[i - 1]);
          if (i < N - 1) vel[i + 1] += spread * (disp[i] - disp[i + 1]);
        }
      }

      ctx.clearRect(0, 0, W, H);

      layers.forEach((ly) => {
        const baseY = H * ly.baseRatio;
        ctx.beginPath();
        ctx.moveTo(0, H);
        let prevX = 0;
        let prevY = baseY + Math.sin(t * ly.speed) * ly.amp + disp[0] * ly.dispScale;
        ctx.lineTo(prevX, prevY);
        for (let i = 1; i < N; i++) {
          const x = (i / (N - 1)) * W;
          const ambient =
            Math.sin(i * ly.freq + t * ly.speed) * ly.amp +
            Math.cos(i * (ly.freq * 0.55) - t * ly.speed * 0.7) * (ly.amp * 0.45);
          const y = baseY + ambient + disp[i] * ly.dispScale;
          const mx = (prevX + x) * 0.5;
          const my = (prevY + y) * 0.5;
          ctx.quadraticCurveTo(prevX, prevY, mx, my);
          prevX = x;
          prevY = y;
        }
        ctx.lineTo(W, prevY);
        ctx.lineTo(W, H);
        ctx.closePath();
        ctx.fillStyle = ly.color;
        ctx.fill();
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      if (container) {
        container.removeEventListener('pointerdown', onPointerDown);
        container.removeEventListener('pointermove', onPointerMove);
      }
    };
  }, [mode]);

  return <canvas ref={canvasRef} className={`pointer-events-none ${className}`} />;
};
