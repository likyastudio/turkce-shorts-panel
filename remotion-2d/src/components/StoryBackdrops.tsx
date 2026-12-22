import React from 'react';
import { BackdropKind } from '../types';

const INK = '#2b1b12';

interface Props {
  kind: BackdropKind;
  frame: number;
  fps: number;
}

export const StoryBackdropExtra: React.FC<Props> = ({ kind, frame, fps }) => {
  const t = frame / fps;

  // 1. Vapur İskelesi (Yağmurlu Gece Boğaz İskelesi)
  if (kind === 'vapur_iskele') {
    const waveShift = Math.sin(t * 2.1) * 18;
    const lampGlow = 0.28 + 0.06 * Math.sin(t * 3.2);
    return (
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#121d33" />
            <stop offset="65%" stopColor="#213552" />
            <stop offset="100%" stopColor="#2e4561" />
          </linearGradient>
        </defs>
        <rect width={1080} height={1050} fill="url(#nightSky)" />
        {/* Istanbul silhouette & domes */}
        <path d="M 0 860 L 140 860 L 165 790 L 190 860 L 320 860 Q 380 760 440 860 L 455 740 L 468 860 L 620 860 Q 670 780 720 860 L 1080 860 L 1080 960 L 0 960 Z" fill="#17243b" />
        {/* Warm city lights across the Bosphorus */}
        {[80, 140, 210, 310, 390, 510, 640, 740, 860, 960].map((cx, i) => (
          <circle key={i} cx={cx} cy={880 + (i % 3) * 14} r={4.5} fill="#ffd984" opacity={0.6 + 0.3 * Math.sin(t * 2 + i)} />
        ))}
        {/* Bosphorus water with animated ripples */}
        <rect x={0} y={930} width={1080} height={420} fill="#1b314d" />
        {[0, 1, 2, 3, 4].map((row) => (
          <path
            key={row}
            d={`M ${-60 + waveShift * (row % 2 === 0 ? 1 : -1)} ${985 + row * 62} Q 260 ${965 + row * 62} 540 ${985 + row * 62} T 1140 ${985 + row * 62}`}
            fill="none"
            stroke="#3a5d82"
            strokeWidth={5}
            opacity={0.45}
          />
        ))}
        {/* Classic white Istanbul ferry moored */}
        <g transform={`translate(240, ${670 + Math.sin(t * 1.6) * 5})`}>
          <path d="M 20 260 L 580 260 L 630 190 L 0 190 Z" fill="#d9d2c0" stroke={INK} strokeWidth={7} />
          <rect x={45} y={115} width={500} height={78} rx={12} fill="#f4ecd8" stroke={INK} strokeWidth={7} />
          <rect x={125} y={55} width={320} height={62} rx={10} fill="#f4ecd8" stroke={INK} strokeWidth={6} />
          <rect x={250} y={5} width={64} height={52} rx={6} fill="#e6b042" stroke={INK} strokeWidth={6} />
          <rect x={250} y={16} width={64} height={14} fill="#2b1b12" />
          {[80, 145, 210, 275, 340, 405, 470].map((wx, i) => (
            <rect key={i} x={wx} y={136} width={44} height={36} rx={6} fill="#ffd878" stroke={INK} strokeWidth={4} />
          ))}
        </g>
        {/* Wet cobblestone pier */}
        <rect x={0} y={1280} width={1080} height={640} fill="#3c3735" stroke={INK} strokeWidth={7} />
        <ellipse cx={220} cy={1420} rx={140} ry={26} fill="#ffd880" opacity={0.18} />
        {/* Vintage pier streetlamp on left */}
        <rect x={122} y={560} width={22} height={780} fill="#2c2420" stroke={INK} strokeWidth={5} />
        <polygon points="88,520 178,520 162,590 104,590" fill="#ffe29a" stroke={INK} strokeWidth={6} />
        <circle cx={133} cy={555} r={175} fill="#ffd87a" opacity={lampGlow} />
      </svg>
    );
  }

  // 2. Vapur Kamarası (Ahşap Boğaz Vapuru İçi)
  if (kind === 'vapur_kamarasi') {
    const boatSway = Math.sin(t * 1.4) * 4;
    return (
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <rect width={1080} height={1920} fill="#c4955e" />
        {/* Wooden cabin ribs */}
        {[180, 540, 900].map((x, i) => (
          <rect key={i} x={x - 16} y={0} width={32} height={1220} fill="#8b5a2b" stroke={INK} strokeWidth={5} />
        ))}
        {/* Ceiling */}
        <rect x={0} y={0} width={1080} height={320} fill="#a67342" stroke={INK} strokeWidth={6} />
        {/* Brass porthole windows looking out at Bosphorus night */}
        {[240, 840].map((cx, idx) => (
          <g key={idx} transform={`translate(${cx}, ${560 + boatSway})`}>
            <circle cx={0} cy={0} r={145} fill="#d6a54a" stroke={INK} strokeWidth={8} />
            <circle cx={0} cy={0} r={116} fill="#182b47" stroke={INK} strokeWidth={6} />
            <circle cx={-35 + idx * 50} cy={-38} r={18} fill="#f9e39d" />
            <rect x={-116} y={32} width={232} height={84} fill="#224163" opacity={0.85} />
            <circle cx={0} cy={0} r={116} fill="none" stroke={INK} strokeWidth={6} />
          </g>
        ))}
        {/* Wooden passenger bench */}
        <rect x={0} y={1180} width={1080} height={240} fill="#8a562c" stroke={INK} strokeWidth={7} />
        <rect x={0} y={1420} width={1080} height={500} fill="#5e3a20" />
      </svg>
    );
  }

  // 3. Vapur Masası (Yakın Plan — Valiz Etiketi & Gizemli Not)
  if (kind === 'vapur_masa') {
    const glow = 0.22 + 0.05 * Math.sin(t * 2.5);
    return (
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <rect width={1080} height={1920} fill="#4a2e1b" />
        {/* Wooden table planks */}
        {[260, 520, 780, 1040, 1300, 1560].map((y, i) => (
          <line key={i} x1={0} y1={y} x2={1080} y2={y} stroke="#2b180c" strokeWidth={5} opacity={0.6} />
        ))}
        {/* Warm lamp spotlight */}
        <circle cx={540} cy={880} r={520} fill="#ffd98a" opacity={glow} />
        {/* Red leather suitcase corner */}
        <rect x={120} y={1180} width={520} height={360} rx={26} fill="#a83228" stroke={INK} strokeWidth={9} />
        <rect x={120} y={1180} width={75} height={75} rx={12} fill="#d6a54a" stroke={INK} strokeWidth={6} />
        <rect x={565} y={1180} width={75} height={75} rx={12} fill="#d6a54a" stroke={INK} strokeWidth={6} />
        <rect x={280} y={1135} width={200} height={52} rx={18} fill="none" stroke="#6e2018" strokeWidth={18} />
        {/* Antique brass tag */}
        <g transform={`translate(660, 1260) rotate(${-8 + Math.sin(t * 2) * 3})`}>
          <rect x={0} y={0} width={190} height={105} rx={14} fill="#e8c36a" stroke={INK} strokeWidth={6} />
          <circle cx={26} cy={52} r={10} fill="#4a2e1b" stroke={INK} strokeWidth={4} />
          <line x1={52} y1={40} x2={165} y2={40} stroke={INK} strokeWidth={5} />
          <line x1={52} y1={66} x2={140} y2={66} stroke={INK} strokeWidth={5} />
        </g>
      </svg>
    );
  }

  // 4. Kadıköy Gece İskelesi (Sisli Gece & Sarı Sokak Lambası)
  if (kind === 'kadikoy_gece') {
    const fogX = Math.sin(t * 0.7) * 55;
    const halo = 0.25 + 0.07 * Math.sin(t * 2.8);
    return (
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <rect width={1080} height={1920} fill="#182638" />
        {/* Misty Kadikoy pier pavilion silhouette */}
        <path d="M 80 1080 L 80 760 Q 540 620 1000 760 L 1000 1080 Z" fill="#23344a" stroke={INK} strokeWidth={6} />
        <circle cx={540} cy={780} r={54} fill="#f2d68d" stroke={INK} strokeWidth={6} />
        <line x1={540} y1={780} x2={540} y2={746} stroke={INK} strokeWidth={6} strokeLinecap="round" />
        <line x1={540} y1={780} x2={565} y2={780} stroke={INK} strokeWidth={6} strokeLinecap="round" />
        {/* Glowing streetlamp right */}
        <rect x={875} y={420} width={22} height={860} fill="#1f1a1c" stroke={INK} strokeWidth={5} />
        <circle cx={886} cy={420} r={210} fill="#ffe082" opacity={halo} />
        <polygon points="846,385 926,385 912,455 860,455" fill="#fff0b3" stroke={INK} strokeWidth={6} />
        {/* Pier stone floor */}
        <rect x={0} y={1240} width={1080} height={680} fill="#2d3038" stroke={INK} strokeWidth={6} />
        {/* Drifting sea fog */}
        <ellipse cx={300 + fogX} cy={1210} rx={420} ry={65} fill="#cbd8e6" opacity={0.14} />
        <ellipse cx={780 - fogX} cy={1300} rx={460} ry={70} fill="#cbd8e6" opacity={0.12} />
      </svg>
    );
  }

  // 5. Çay Bahçesi (Güneşli Boğaz Kenarı Final)
  if (kind === 'cay_bahcesi') {
    const birdX = ((t * 48) % 1260) - 90;
    const wave = Math.sin(t * 2.2) * 14;
    return (
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="morningSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f9d89c" />
            <stop offset="55%" stopColor="#fdecc8" />
            <stop offset="100%" stopColor="#cbe3eb" />
          </linearGradient>
        </defs>
        <rect width={1080} height={960} fill="url(#morningSky)" />
        <circle cx={860} cy={290} r={92} fill="#ffe484" opacity={0.85} />
        {/* Drifting seagulls */}
        <path d={`M ${birdX} 340 Q ${birdX + 22} 318 ${birdX + 44} 340 Q ${birdX + 66} 318 ${birdX + 88} 340`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />
        {/* Sparkling Bosphorus water */}
        <rect x={0} y={880} width={1080} height={420} fill="#4d91a8" stroke={INK} strokeWidth={5} />
        {[0, 1, 2].map((r) => (
          <path key={r} d={`M ${-40 + wave} ${950 + r * 85} Q 260 ${930 + r * 85} 540 ${950 + r * 85} T 1120 ${950 + r * 85}`} fill="none" stroke="#a6dce8" strokeWidth={6} opacity={0.55} />
        ))}
        {/* Tea garden stone parapet & warm checkered table */}
        <rect x={0} y={1220} width={1080} height={700} fill="#d8b589" stroke={INK} strokeWidth={7} />
        <rect x={0} y={1360} width={1080} height={560} fill="#b84a39" stroke={INK} strokeWidth={7} />
        {Array.from({ length: 8 }).map((_, i) => (
          <rect key={i} x={i * 150} y={1360} width={75} height={560} fill="#f4ebd4" opacity={0.22} />
        ))}
      </svg>
    );
  }

  // 6. Asansör Holü (Eski Ahşap & Pirinç Asansör)
  if (kind === 'asansor') {
    const floorLit = Math.floor(t * 1.1) % 3 + 1;
    return (
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <rect width={1080} height={1920} fill="#d8be8a" />
        <rect x={0} y={1220} width={1080} height={700} fill="#8c7a62" stroke={INK} strokeWidth={6} />
        {/* Vintage brass elevator frame */}
        <rect x={230} y={380} width={620} height={920} rx={12} fill="#6b4423" stroke={INK} strokeWidth={9} />
        <rect x={280} y={430} width={520} height={850} fill="#c49452" stroke={INK} strokeWidth={6} />
        {/* Brass floor dial */}
        <rect x={390} y={240} width={300} height={105} rx={18} fill="#2b1b12" stroke="#e6c367" strokeWidth={6} />
        {[1, 2, 3].map((n) => (
          <g key={n} transform={`translate(${455 + (n - 1) * 85}, 292)`}>
            <circle r={28} fill={floorLit === n ? '#ffd23f' : '#4a3525'} stroke="#e6c367" strokeWidth={3} />
            <text x={0} y={11} textAnchor="middle" fontFamily="DejaVu Sans" fontWeight={900} fontSize={30} fill={floorLit === n ? '#2b1b12' : '#9c866e'}>{n}</text>
          </g>
        ))}
      </svg>
    );
  }

  // 7. Balkon (Güneşli Sardunyalı Balkon)
  if (kind === 'balkon') {
    const sway = Math.sin(t * 2.0) * 6;
    return (
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <rect width={1080} height={1280} fill="#f7deb0" />
        <rect x={680} y={0} width={400} height={1280} fill="#e8c88c" stroke={INK} strokeWidth={6} />
        {/* Clothesline with swaying wooden clothespins */}
        <path d="M 0 380 Q 540 450 1080 370" fill="none" stroke={INK} strokeWidth={5} />
        {[240, 520, 810].map((cx, i) => (
          <g key={i} transform={`translate(${cx}, ${408 + (i === 1 ? 10 : 0)}) rotate(${sway * (i % 2 === 0 ? 1 : -1)})`}>
            <rect x={-9} y={0} width={18} height={64} rx={4} fill="#c98e48" stroke={INK} strokeWidth={4} />
          </g>
        ))}
        {/* Wrought iron railing & red geraniums */}
        <rect x={0} y={1140} width={1080} height={24} fill="#2b211b" />
        {Array.from({ length: 12 }).map((_, i) => (
          <rect key={i} x={45 + i * 90} y={1164} width={14} height={240} fill="#2b211b" />
        ))}
        <rect x={0} y={1400} width={1080} height={520} fill="#c79b6b" stroke={INK} strokeWidth={7} />
      </svg>
    );
  }

  // 8. Kömürlük (Gizemli Bodrum Deposu)
  const bulbSwing = Math.sin(t * 1.5) * 6;
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
      <rect width={1080} height={1920} fill="#3d2c20" />
      {/* Wooden cellar planks */}
      <rect x={280} y={440} width={520} height={880} rx={8} fill="#5e3e24" stroke={INK} strokeWidth={9} />
      {[380, 480, 580, 680].map((x, i) => (
        <line key={i} x1={x} y1={440} x2={x} y2={1320} stroke={INK} strokeWidth={5} opacity={0.6} />
      ))}
      <circle cx={730} cy={880} r={18} fill="#d6a54a" stroke={INK} strokeWidth={5} />
      {/* Hanging bare bulb */}
      <g transform={`translate(540, 0) rotate(${bulbSwing})`}>
        <line x1={0} y1={0} x2={0} y2={260} stroke={INK} strokeWidth={6} />
        <circle cx={0} cy={285} r={30} fill="#ffe48c" stroke={INK} strokeWidth={5} />
        <circle cx={0} cy={285} r={220} fill="#ffd978" opacity={0.22} />
      </g>
      <rect x={0} y={1320} width={1080} height={600} fill="#2b1e16" stroke={INK} strokeWidth={7} />
    </svg>
  );
};
