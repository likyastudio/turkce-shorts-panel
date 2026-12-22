import React from 'react';
import { BackdropKind } from '../types';
import { StoryBackdropExtra } from './StoryBackdrops';

const INK = '#3a2314';

const EXTRA_KINDS: BackdropKind[] = [
  'vapur_iskele',
  'vapur_kamarasi',
  'vapur_masa',
  'kadikoy_gece',
  'cay_bahcesi',
  'asansor',
  'balkon',
  'komurluk',
];

interface Props {
  kind: BackdropKind;
  frame: number;
  fps: number;
  hideLamp?: boolean;
}

export const Foreground2D: React.FC<{ kind: BackdropKind }> = ({ kind }) => {
  if (kind === 'mutfak') {
    return (
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {/* Cream kitchen counter top in front of characters' waists */}
        <rect x={0} y={1205} width={1080} height={135} fill="#e6dab7" stroke={INK} strokeWidth={6} />
        {/* Patterned burgundy Turkish tablecloth */}
        <rect x={0} y={1340} width={1080} height={580} fill="#8a332a" />
        <path
          d={
            Array.from({ length: 12 })
              .map((_, i) => `M ${i * 90} 1340 L ${i * 90 + 45} 1392 L ${(i + 1) * 90} 1340`)
              .join(' ') + ' L 1080 1340 L 0 1340 Z'
          }
          fill="#e8dcc0"
          stroke={INK}
          strokeWidth={4}
        />
        {Array.from({ length: 7 }).map((_, row) =>
          Array.from({ length: 8 }).map((_, col) => (
            <g
              key={`cs${row}-${col}`}
              transform={`translate(${65 + col * 135}, ${1450 + row * 80})`}
              opacity={0.32}
            >
              <line x1={-12} y1={-12} x2={12} y2={12} stroke="#e9b88a" strokeWidth={5} strokeLinecap="round" />
              <line x1={12} y1={-12} x2={-12} y2={12} stroke="#e9b88a" strokeWidth={5} strokeLinecap="round" />
            </g>
          ))
        )}
        {/* Bowl of roasted snacks + Turkish tea glass on counter */}
        <g transform="translate(540, 1285)">
          <ellipse cx={-26} cy={-26} rx={18} ry={12} fill="#9c6234" stroke={INK} strokeWidth={4} />
          <ellipse cx={0} cy={-32} rx={18} ry={12} fill="#8a5228" stroke={INK} strokeWidth={4} />
          <ellipse cx={26} cy={-25} rx={18} ry={12} fill="#a86a3a" stroke={INK} strokeWidth={4} />
          <path d="M -82 -22 Q -68 38 0 38 Q 68 38 82 -22 Z" fill="#f3ead3" stroke={INK} strokeWidth={5.5} />
          {[-42, -14, 14, 42].map((dx, i) => (
            <circle key={i} cx={dx} cy={4} r={7} fill={i % 2 === 0 ? '#c83e2b' : '#2b6b70'} />
          ))}
        </g>
        <g transform="translate(885, 1278)">
          <ellipse cx={0} cy={22} rx={48} ry={12} fill="#f4ead2" stroke={INK} strokeWidth={5} />
          <path d="M -24 -68 Q -12 -22 -28 16 Q 0 24 28 16 Q 12 -22 24 -68 Z" fill="#f9f3e3" stroke={INK} strokeWidth={5} />
          <path d="M -18 -40 Q -12 -18 -24 14 Q 0 20 24 14 Q 12 -18 18 -40 Z" fill="#a83422" opacity={0.9} />
        </g>
      </svg>
    );
  }
  if (kind === 'yatak_odasi') {
    return (
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <rect x={0} y={960} width={1080} height={960} fill="#3c827a" stroke={INK} strokeWidth={6} />
        <rect x={0} y={920} width={1080} height={70} fill="#f0eadb" stroke={INK} strokeWidth={5} />
        {Array.from({ length: 18 }).map((_, i) => (
          <circle key={i} cx={30 + i * 60} cy={992} r={24} fill="#f0eadb" stroke={INK} strokeWidth={4} />
        ))}
        {Array.from({ length: 9 }).map((_, r) =>
          Array.from({ length: 8 }).map((_, c) => (
            <g key={`q${r}-${c}`} transform={`translate(${68 + c * 135}, ${1060 + r * 110})`} opacity={0.45}>
              <polygon points="0,-46 60,0 0,46 -60,0" fill="none" stroke="#24544e" strokeWidth={4} />
              <circle cx={0} cy={0} r={6} fill="#e6c367" />
            </g>
          ))
        )}
      </svg>
    );
  }
  return null;
};

/**
 * Warm retro 2D Turkish home & apartment backdrops matching the cozy thick-brown-ink storybook style.
 */
export const Backdrop2D: React.FC<Props> = ({ kind, frame, fps, hideLamp }) => {
  if (EXTRA_KINDS.includes(kind)) {
    return <StoryBackdropExtra kind={kind} frame={frame} fps={fps} />;
  }
  const t = frame / fps;
  const steamOffset = (t * 45) % 100;
  const lampSway = Math.sin(t * 1.4) * 2.2;

  if (kind === 'mutfak') {
    return (
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        {/* Warm mustard upper wall */}
        <rect x={0} y={0} width={1080} height={740} fill="#d7be7a" />
        {/* Soft warm lamp glow */}
        <radialGradient id="lampGlow" cx="50%" cy="22%" r="48%">
          <stop offset="0%" stopColor="#fff3c4" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#d7be7a" stopOpacity="0" />
        </radialGradient>
        <rect x={0} y={0} width={1080} height={820} fill="url(#lampGlow)" />

        {/* Retro teal tiled backsplash */}
        <rect x={0} y={560} width={1080} height={700} fill="#88b8ac" />
        {/* Tile grid */}
        {Array.from({ length: 8 }).map((_, i) => (
          <line key={`v${i}`} x1={i * 150} y1={560} x2={i * 150} y2={1260} stroke="#74a599" strokeWidth={3} />
        ))}
        {Array.from({ length: 5 }).map((_, j) => (
          <line key={`h${j}`} x1={0} y1={560 + j * 140} x2={1080} y2={560 + j * 140} stroke="#74a599" strokeWidth={3} />
        ))}
        {/* Cute orange retro tile flower crosses */}
        {[
          [150, 700],
          [450, 840],
          [750, 700],
          [900, 840],
        ].map(([cx, cy], idx) => (
          <g key={`fl${idx}`} transform={`translate(${cx},${cy})`} opacity={0.75}>
            <ellipse cx={0} cy={-16} rx={8} ry={14} fill="#df8253" />
            <ellipse cx={0} cy={16} rx={8} ry={14} fill="#df8253" />
            <ellipse cx={-16} cy={0} rx={14} ry={8} fill="#df8253" />
            <ellipse cx={16} cy={0} rx={14} ry={8} fill="#df8253" />
            <circle cx={0} cy={0} r={5} fill="#f4e4b7" />
          </g>
        ))}

        {/* Left evening window with crescent moon & city silhouette */}
        <g transform="translate(36, 170)">
          <rect x={0} y={0} width={235} height={350} rx={10} fill="#253852" stroke={INK} strokeWidth={6} />
          <circle cx={155} cy={90} r={30} fill="#f8e39c" />
          <circle cx={168} cy={82} r={26} fill="#253852" />
          <circle cx={65} cy={70} r={4} fill="#fff3c4" />
          <circle cx={95} cy={135} r={3} fill="#fff3c4" />
          <rect x={10} y={245} width={75} height={100} fill="#1b2a40" />
          <rect x={85} y={215} width={65} height={130} fill="#182438" />
          <rect x={150} y={260} width={75} height={85} fill="#1b2a40" />
          <rect x={102} y={245} width={16} height={22} fill="#f4cb67" />
          <rect x={34} y={272} width={16} height={22} fill="#f4cb67" />
          <line x1={118} y1={0} x2={118} y2={350} stroke={INK} strokeWidth={6} />
          <line x1={0} y1={175} x2={235} y2={175} stroke={INK} strokeWidth={6} />
          <path d="M 0 0 Q 55 120 22 350 L 0 350 Z" fill="#efe1be" stroke={INK} strokeWidth={5} />
        </g>

        {/* Right wooden spice shelf with colorful jars & triangular pennant trim */}
        <g transform="translate(740, 290)">
          <rect x={0} y={70} width={340} height={22} fill="#8c5a32" stroke={INK} strokeWidth={5} />
          <rect x={30} y={-10} width={58} height={80} rx={10} fill="#d8a348" stroke={INK} strokeWidth={5} />
          <rect x={38} y={-24} width={42} height={18} rx={4} fill="#b84231" stroke={INK} strokeWidth={4} />
          <rect x={115} y={-2} width={58} height={72} rx={10} fill="#b84231" stroke={INK} strokeWidth={5} />
          <rect x={123} y={-16} width={42} height={18} rx={4} fill="#d8a348" stroke={INK} strokeWidth={4} />
          <rect x={200} y={-16} width={62} height={86} rx={10} fill="#669454" stroke={INK} strokeWidth={5} />
          <rect x={208} y={-30} width={46} height={18} rx={4} fill="#8c5a32" stroke={INK} strokeWidth={4} />
          {[0, 1, 2, 3, 4].map((i) => (
            <polygon
              key={i}
              points={`${10 + i * 64},92 ${42 + i * 64},150 ${74 + i * 64},92`}
              fill="#f3ead3"
              stroke={INK}
              strokeWidth={4}
            />
          ))}
        </g>

        {/* Swaying red retro pendant lamp (hidden when wall gauge sits top-center) */}
        {!hideLamp && (
          <g transform={`translate(540, 0) rotate(${lampSway})`}>
            <line x1={0} y1={0} x2={0} y2={125} stroke={INK} strokeWidth={6} />
            <path d="M -82 178 Q 0 98 82 178 Z" fill="#c94a38" stroke={INK} strokeWidth={6} />
            <ellipse cx={0} cy={178} rx={82} ry={14} fill="#f7de9c" stroke={INK} strokeWidth={5} />
          </g>
        )}

        {/* Iconic steaming Turkish stacked teapot (Çaydanlık) */}
        <g transform="translate(540, 740)">
          {[0, 1, 2].map((i) => {
            const p = (steamOffset + i * 33) % 100;
            const sy = -125 - p * 1.3;
            const sx = -95 + Math.sin(t * 3 + i * 2) * 14;
            const op = Math.sin((p / 100) * Math.PI) * 0.55;
            return (
              <circle key={i} cx={sx} cy={sy} r={14 + p * 0.18} fill="#fffaf0" opacity={op} />
            );
          })}
          <rect x={-130} y={115} width={260} height={22} rx={6} fill="#6b442a" stroke={INK} strokeWidth={5} />
          <path d="M -85 115 L -72 15 Q 0 0 72 15 L 85 115 Z" fill="#c83e2b" stroke={INK} strokeWidth={6} />
          <path d="M -78 75 Q -128 50 -128 18 L -110 22 Q -106 48 -74 52 Z" fill="#c83e2b" stroke={INK} strokeWidth={5} />
          <path d="M 76 30 Q 124 35 120 78 Q 116 105 82 100" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
          <circle cx={-28} cy={78} r={7} fill="#f5ecd7" />
          <circle cx={0} cy={78} r={7} fill="#f5ecd7" />
          <circle cx={28} cy={78} r={7} fill="#f5ecd7" />
          <path d="M -52 15 L -44 -58 Q 0 -68 44 -58 L 52 15 Z" fill="#f2e7cc" stroke={INK} strokeWidth={6} />
          <path d="M 48 -42 Q 82 -52 84 -70" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
          <path d="M -48 -44 Q -80 -38 -78 -10 Q -76 8 -50 6" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
          <ellipse cx={0} cy={-58} rx={44} ry={10} fill="#f2e7cc" stroke={INK} strokeWidth={5} />
          <circle cx={0} cy={-74} r={11} fill="#c83e2b" stroke={INK} strokeWidth={5} />
        </g>
      </svg>
    );
  }

  if (kind === 'apartman') {
    return (
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        {/* Warm Turkish apartment stairwell / hallway */}
        <rect x={0} y={0} width={1080} height={1340} fill="#d9c698" />
        {/* Lower painted dado rail */}
        <rect x={0} y={860} width={1080} height={480} fill="#89a894" stroke={INK} strokeWidth={5} />
        {/* Marble patterned floor */}
        <rect x={0} y={1340} width={1080} height={580} fill="#cbb994" stroke={INK} strokeWidth={6} />
        {Array.from({ length: 6 }).map((_, i) => (
          <line key={i} x1={i * 210} y1={1340} x2={i * 210 - 90} y2={1920} stroke="#a69370" strokeWidth={4} />
        ))}

        {/* Two heavy wooden apartment doors with brass peepholes & door numbers */}
        {[
          { x: 95, num: 'DAİRE 4', color: '#7a4b2a' },
          { x: 645, num: 'DAİRE 5', color: '#6b3f22' },
        ].map((door) => (
          <g key={door.num} transform={`translate(${door.x}, 400)`}>
            <rect x={0} y={0} width={340} height={940} rx={10} fill={door.color} stroke={INK} strokeWidth={7} />
            <rect x={36} y={48} width={268} height={360} rx={6} fill="none" stroke={INK} strokeWidth={5} opacity={0.5} />
            <rect x={36} y={450} width={268} height={410} rx={6} fill="none" stroke={INK} strokeWidth={5} opacity={0.5} />
            {/* Brass nameplate */}
            <rect x={95} y={130} width={150} height={56} rx={8} fill="#e8c266" stroke={INK} strokeWidth={4} />
            <text x={170} y={168} textAnchor="middle" fontFamily="DejaVu Sans" fontWeight="bold" fontSize={28} fill={INK}>
              {door.num}
            </text>
            {/* Peephole */}
            <circle cx={170} cy={270} r={14} fill="#e8c266" stroke={INK} strokeWidth={4} />
            <circle cx={170} cy={270} r={6} fill="#212529" />
            {/* Handle */}
            <circle cx={292} cy={490} r={16} fill="#e8c266" stroke={INK} strokeWidth={4} />
          </g>
        ))}

        {/* Apartment stairwell warm globe light */}
        <g transform="translate(540, 120)">
          <rect x={-30} y={-20} width={60} height={36} rx={6} fill="#5c3a21" stroke={INK} strokeWidth={5} />
          <circle cx={0} cy={55} r={52} fill="#fff3c4" stroke={INK} strokeWidth={6} />
        </g>
        {/* Welcome mats */}
        <rect x={140} y={1380} width={250} height={68} rx={10} fill="#9e3b2e" stroke={INK} strokeWidth={5} />
        <rect x={690} y={1380} width={250} height={68} rx={10} fill="#3d6b5c" stroke={INK} strokeWidth={5} />
      </svg>
    );
  }

  if (kind === 'koridor') {
    return (
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        {/* Moody warm evening hallway */}
        <rect x={0} y={0} width={1080} height={1340} fill="#564331" />
        {/* Warm light spilling from right room doorway */}
        <polygon points="780,320 1080,320 1080,1520 520,1520" fill="#e8b85c" opacity={0.28} />
        <rect x={780} y={320} width={240} height={1020} fill="#e0ab48" stroke={INK} strokeWidth={7} />
        {/* Left dark door */}
        <rect x={55} y={340} width={220} height={1000} fill="#3e2c1e" stroke={INK} strokeWidth={7} />
        {/* Framed pictures on corridor wall */}
        <rect x={335} y={480} width={165} height={195} rx={6} fill="#e6d6b0" stroke={INK} strokeWidth={6} />
        <circle cx={418} cy={565} r={34} fill="#8a332a" opacity={0.7} />
        <rect x={540} y={455} width={175} height={215} rx={6} fill="#e6d6b0" stroke={INK} strokeWidth={6} />
        <path d="M 565 620 L 610 530 L 650 585 L 690 505" fill="none" stroke="#c84a36" strokeWidth={7} strokeLinecap="round" />
        {/* Wooden floor + patterned hallway runner rug */}
        <rect x={0} y={1340} width={1080} height={580} fill="#8a623c" stroke={INK} strokeWidth={6} />
        <rect x={0} y={1420} width={1080} height={135} fill="#a83b2e" stroke={INK} strokeWidth={5} />
        {Array.from({ length: 10 }).map((_, i) => (
          <polygon
            key={i}
            points={`${45 + i * 110},1488 ${75 + i * 110},1455 ${105 + i * 110},1488 ${75 + i * 110},1520`}
            fill="#e9c874"
          />
        ))}
      </svg>
    );
  }

  if (kind === 'yatak_odasi') {
    return (
      <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        {/* Cozy top-down Turkish bedroom shot (matching sample f3.jpg!) */}
        <rect x={0} y={0} width={1080} height={310} fill="#6e4a2b" stroke={INK} strokeWidth={6} />
        {[120, 340, 540, 740, 960].map((cx, i) => (
          <ellipse key={i} cx={cx} cy={155} rx={68} ry={96} fill="#845a35" opacity={0.55} />
        ))}
        {/* Cream bed sheet */}
        <rect x={0} y={310} width={1080} height={680} fill="#e7e1d1" />
        {/* Two embroidered pillows */}
        {[90, 575].map((px, idx) => (
          <g key={idx} transform={`translate(${px}, 370)`}>
            <rect x={0} y={0} width={415} height={470} rx={48} fill="#f2ede0" stroke="#c5bba6" strokeWidth={6} />
            {/* Tiny embroidered corner flowers */}
            <circle cx={48} cy={52} r={8} fill="#d65a42" />
            <circle cx={365} cy={52} r={8} fill="#d65a42" />
            <circle cx={58} cy={62} r={6} fill="#e6b850" />
            <circle cx={355} cy={62} r={6} fill="#e6b850" />
          </g>
        ))}
        {/* Quilted teal blanket in foreground */}
        <rect x={0} y={960} width={1080} height={960} fill="#3c827a" stroke={INK} strokeWidth={6} />
        {/* Scalloped lace top edge of quilt */}
        <rect x={0} y={920} width={1080} height={70} fill="#f0eadb" stroke={INK} strokeWidth={5} />
        {Array.from({ length: 18 }).map((_, i) => (
          <circle key={i} cx={30 + i * 60} cy={992} r={24} fill="#f0eadb" stroke={INK} strokeWidth={4} />
        ))}
        {/* Diamond quilt stitching */}
        {Array.from({ length: 9 }).map((_, r) =>
          Array.from({ length: 8 }).map((_, c) => (
            <g key={`q${r}-${c}`} transform={`translate(${68 + c * 135}, ${1060 + r * 110})`} opacity={0.45}>
              <polygon points="0,-46 60,0 0,46 -60,0" fill="none" stroke="#24544e" strokeWidth={4} />
              <circle cx={0} cy={0} r={6} fill="#e6c367" />
            </g>
          ))
        )}
      </svg>
    );
  }

  // Default: 'salon' — cozy Turkish living room
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
      <rect x={0} y={0} width={1080} height={1160} fill="#dfc992" />
      {/* Subtle vintage vertical wallpaper stripes */}
      {Array.from({ length: 14 }).map((_, i) => (
        <rect key={i} x={i * 80} y={0} width={36} height={1160} fill="#d5bc80" opacity={0.4} />
      ))}
      {/* Warm framed portrait & retro clock on wall */}
      <rect x={110} y={360} width={220} height={270} rx={8} fill="#f4ead2" stroke={INK} strokeWidth={7} />
      <rect x={135} y={385} width={170} height={220} fill="#88b8ac" stroke={INK} strokeWidth={4} />
      <circle cx={220} cy={475} r={34} fill="#e6b850" />
      <path d="M 140 600 Q 220 510 300 600 Z" fill="#5c8a5e" />

      {/* Warm evening window on right */}
      <g transform="translate(760, 250)">
        <rect x={0} y={0} width={250} height={420} rx={10} fill="#23364f" stroke={INK} strokeWidth={6} />
        <circle cx={175} cy={95} r={28} fill="#f8e39c" />
        <circle cx={188} cy={88} r={24} fill="#23364f" />
        <line x1={125} y1={0} x2={125} y2={420} stroke={INK} strokeWidth={6} />
        <line x1={0} y1={210} x2={250} y2={210} stroke={INK} strokeWidth={6} />
      </g>

      {/* Cozy retro patterned sofa back */}
      <rect x={60} y={920} width={960} height={360} rx={45} fill="#b54434" stroke={INK} strokeWidth={7} />
      <rect x={110} y={960} width={860} height={240} rx={30} fill="#c85341" stroke={INK} strokeWidth={5} />

      {/* Coffee table & Turkish kilim lower foreground */}
      <rect x={0} y={1260} width={1080} height={120} fill="#7d4f2a" stroke={INK} strokeWidth={6} />
      <rect x={0} y={1380} width={1080} height={540} fill="#6d3a2c" />
      {Array.from({ length: 6 }).map((_, i) => (
        <polygon
          key={i}
          points={`${90 + i * 180},1520 ${160 + i * 180},1450 ${230 + i * 180},1520 ${160 + i * 180},1590`}
          fill="#d9a54c"
          opacity={0.35}
        />
      ))}
    </svg>
  );
};
