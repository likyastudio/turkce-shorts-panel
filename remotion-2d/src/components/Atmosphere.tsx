import React from 'react';
import { AtmosphereKind } from '../types';

interface Props {
  kind?: AtmosphereKind;
  frame: number;
  fps: number;
}

export const AtmosphereOverlay: React.FC<Props> = ({ kind, frame, fps }) => {
  if (!kind || kind === 'none') return null;
  const t = frame / fps;

  if (kind === 'dust' || kind === 'sparkles') {
    const isSparkle = kind === 'sparkles';
    const motes = Array.from({ length: 18 }, (_, i) => {
      const seed = (i * 137.5) % 100;
      const x = ((seed * 11.3 + t * (12 + (i % 5) * 4)) % 1140) - 30;
      const y = ((i * 107 + Math.sin(t * 0.9 + i) * 35 - t * (16 + (i % 4) * 5)) % 1920 + 1920) % 1920;
      const r = isSparkle ? 3.5 + (i % 4) * 2.2 : 2.5 + (i % 3) * 1.8;
      const op = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * (isSparkle ? 4.2 : 1.8) + i * 1.7));
      return { x, y, r, op };
    });
    return (
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {motes.map((m, idx) => (
          <circle
            key={idx}
            cx={m.x}
            cy={m.y}
            r={m.r}
            fill={isSparkle ? '#ffe57f' : '#fff2d0'}
            opacity={m.op}
          />
        ))}
      </svg>
    );
  }

  if (kind === 'night_glow') {
    const pulse = 0.16 + 0.06 * Math.sin(t * 2.4);
    const sweepX = 540 + Math.sin(t * 0.9) * 110;
    return (
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <defs>
          <radialGradient id="nightLamp" cx="50%" cy="28%" r="55%">
            <stop offset="0%" stopColor="#ffd88a" stopOpacity={pulse} />
            <stop offset="65%" stopColor="#3a2314" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#0f0b18" stopOpacity="0.48" />
          </radialGradient>
        </defs>
        <rect width="1080" height="1920" fill="url(#nightLamp)" />
        <ellipse cx={sweepX} cy={460} rx={260} ry={220} fill="#ffe09e" opacity={0.07} />
      </svg>
    );
  }

  if (kind === 'sunbeams') {
    const shift = Math.sin(t * 0.65) * 28;
    const op = 0.11 + 0.04 * Math.sin(t * 1.3);
    return (
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <polygon points={`${120 + shift},0 ${420 + shift},0 ${880 + shift},1920 ${500 + shift},1920`} fill="#fff1c2" opacity={op} />
        <polygon points={`${540 + shift},0 ${760 + shift},0 ${1180 + shift},1920 ${920 + shift},1920`} fill="#ffe7a3" opacity={op * 0.75} />
      </svg>
    );
  }

  if (kind === 'steam') {
    const wisps = [0, 1, 2, 3].map((i) => {
      const cy = 1260 - ((t * 55 + i * 110) % 440);
      const cx = 480 + i * 42 + Math.sin(t * 2.1 + i * 1.4) * 26;
      const op = Math.max(0, Math.sin(((1260 - cy) / 440) * Math.PI) * 0.28);
      return { cx, cy, op, r: 26 + ((1260 - cy) / 440) * 32 };
    });
    return (
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {wisps.map((w, idx) => (
          <circle key={idx} cx={w.cx} cy={w.cy} r={w.r} fill="#fff7e6" opacity={w.op} />
        ))}
      </svg>
    );
  }

  if (kind === 'rain') {
    const drops = Array.from({ length: 28 }, (_, i) => {
      const x = ((i * 73 + t * 90) % 1160) - 40;
      const y = ((i * 139 + t * 920) % 2020) - 50;
      return { x, y };
    });
    return (
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {drops.map((d, idx) => (
          <line key={idx} x1={d.x} y1={d.y} x2={d.x - 10} y2={d.y + 42} stroke="#d8ecff" strokeWidth="3" strokeLinecap="round" opacity="0.34" />
        ))}
      </svg>
    );
  }

  return null;
};
