import React from 'react';
import { interpolate, spring } from 'remotion';
import { GaugeSpec, PhonePopupSpec, ThoughtSpec } from '../types';

const INK = '#3a2314';

export const WallGauge: React.FC<{ spec: GaugeSpec; localFrame: number; fps: number }> = ({
  spec,
  localFrame,
  fps,
}) => {
  const prog = spring({ frame: localFrame, fps, config: { damping: 14, stiffness: 80 } });
  const val = interpolate(prog, [0, 1], [spec.from, spec.to]);
  // Map 0..1 to -72deg .. +72deg
  const angle = -72 + val * 144;
  const cx = spec.x ?? 540;
  const cy = spec.y ?? 255;
  const sc = spec.scale ?? 1.0;

  return (
    <g transform={`translate(${cx}, ${cy}) scale(${sc})`}>
      {/* Wooden outer ring */}
      <circle cx={0} cy={0} r={136} fill="#6b4428" stroke={INK} strokeWidth={8} />
      <circle cx={0} cy={0} r={112} fill="#f4ebd4" stroke={INK} strokeWidth={6} />
      {/* Colored arc segments (Green -> Yellow -> Orange -> Red) */}
      <path d="M -86 12 A 88 88 0 0 1 -46 -74" fill="none" stroke="#85b568" strokeWidth={24} />
      <path d="M -44 -76 A 88 88 0 0 1 18 -86" fill="none" stroke="#e9c85b" strokeWidth={24} />
      <path d="M 20 -85 A 88 88 0 0 1 68 -55" fill="none" stroke="#df8443" strokeWidth={24} />
      <path d="M 70 -53 A 88 88 0 0 1 86 12" fill="none" stroke="#c83e2b" strokeWidth={24} />

      {/* 3 retro emoji icons inside dial */}
      <g transform="translate(-52, 8)">
        <circle r={17} fill="#a6cf8b" stroke={INK} strokeWidth={3.5} />
        <circle cx={-5} cy={-3} r={2.5} fill={INK} />
        <circle cx={5} cy={-3} r={2.5} fill={INK} />
        <path d="M -7 5 Q 0 11 7 5" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      </g>
      <g transform="translate(0, -34)">
        <circle r={17} fill="#f4d873" stroke={INK} strokeWidth={3.5} />
        <circle cx={-5} cy={-3} r={2.5} fill={INK} />
        <circle cx={5} cy={-3} r={2.5} fill={INK} />
        <line x1={-6} y1={6} x2={6} y2={6} stroke={INK} strokeWidth={3} strokeLinecap="round" />
      </g>
      <g transform="translate(52, 8)">
        <circle r={17} fill="#db6251" stroke={INK} strokeWidth={3.5} />
        <circle cx={-5} cy={-2} r={2.5} fill={INK} />
        <circle cx={5} cy={-2} r={2.5} fill={INK} />
        <path d="M -7 8 Q 0 2 7 8" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      </g>

      {/* Animated needle */}
      <g transform={`translate(0, 14) rotate(${angle})`}>
        <polygon points="-7,12 0,-86 7,12" fill={INK} />
        <circle cx={0} cy={0} r={15} fill="#e6b850" stroke={INK} strokeWidth={5} />
      </g>

      {/* Optional vintage label plaque below dial */}
      {spec.label && (
        <g transform="translate(0, 152)">
          <rect x={-125} y={-24} width={250} height={46} rx={14} fill="#3a2314" stroke="#f4ebd4" strokeWidth={4} />
          <text
            x={0}
            y={7}
            textAnchor="middle"
            fontFamily="DejaVu Sans"
            fontWeight="bold"
            fontSize={24}
            fill="#ffd23f"
          >
            {spec.label}
          </text>
        </g>
      )}
    </g>
  );
};

export const ThoughtBubble: React.FC<{ spec: ThoughtSpec; localFrame: number; fps: number }> = ({
  spec,
  localFrame,
  fps,
}) => {
  const sc = spring({ frame: localFrame, fps, config: { damping: 12, stiffness: 120 } });
  const fontSize = spec.text.length > 14 ? 23 : 28;
  return (
    <g transform={`translate(${spec.x}, ${spec.y}) scale(${sc})`}>
      <circle cx={-105} cy={108} r={14} fill="#f7efda" stroke={INK} strokeWidth={5} />
      <circle cx={-74} cy={78} r={22} fill="#f7efda" stroke={INK} strokeWidth={5} />
      <rect x={-172} y={-78} width={344} height={138} rx={62} fill="#f7efda" stroke={INK} strokeWidth={7} />
      <text
        x={0}
        y={spec.emoji ? -18 : 6}
        textAnchor="middle"
        fontFamily="DejaVu Sans"
        fontWeight="bold"
        fontSize={fontSize}
        fill={INK}
      >
        {spec.text}
      </text>
      {spec.emoji && (
        <text x={0} y={36} textAnchor="middle" fontSize={42}>
          {spec.emoji}
        </text>
      )}
    </g>
  );
};

export const PhonePopup: React.FC<{ spec: PhonePopupSpec; localFrame: number; fps: number }> = ({
  spec,
  localFrame,
  fps,
}) => {
  const sc = spring({ frame: localFrame, fps, config: { damping: 13, stiffness: 110 } });
  const ySlide = interpolate(sc, [0, 1], [320, 0]);
  const hdrSize = spec.header.length > 15 ? 24 : 30;
  return (
    <g transform={`translate(540, ${760 + ySlide}) scale(${0.88 + 0.12 * sc})`}>
      {/* Dark teal retro smartphone bezel */}
      <rect x={-246} y={-380} width={492} height={760} rx={48} fill="#2b555a" stroke={INK} strokeWidth={10} />
      <rect x={-218} y={-338} width={436} height={666} rx={26} fill="#f4ebd4" stroke={INK} strokeWidth={6} />
      {/* Top notch */}
      <rect x={-64} y={-362} width={128} height={14} rx={7} fill="#183438" />
      {/* Notification Header */}
      <rect
        x={-194}
        y={-292}
        width={388}
        height={84}
        rx={18}
        fill={spec.accent || '#c83e2b'}
        stroke={INK}
        strokeWidth={5}
      />
      <text
        x={0}
        y={-241}
        textAnchor="middle"
        fontFamily="DejaVu Sans"
        fontWeight="bold"
        fontSize={hdrSize}
        fill="#ffffff"
      >
        {spec.header}
      </text>
      {/* Message Card */}
      <rect x={-194} y={-172} width={388} height={330} rx={22} fill="#fffaf0" stroke={INK} strokeWidth={5} />
      {spec.message.split('\n').map((line, i) => (
        <text
          key={i}
          x={0}
          y={-68 + i * 52}
          textAnchor="middle"
          fontFamily="DejaVu Sans"
          fontWeight="bold"
          fontSize={line.length > 18 ? 24 : 28}
          fill={INK}
        >
          {line}
        </text>
      ))}
      {spec.sub && (
        <text
          x={0}
          y={224}
          textAnchor="middle"
          fontFamily="DejaVu Sans"
          fontWeight="bold"
          fontSize={25}
          fill="#8a332a"
        >
          {spec.sub}
        </text>
      )}
    </g>
  );
};

export const CliffhangerBanner: React.FC<{
  badge: string;
  title: string;
  sub: string;
  localFrame: number;
  fps: number;
}> = ({ badge, title, sub, localFrame, fps }) => {
  const sc = spring({ frame: localFrame, fps, config: { damping: 11, stiffness: 120 } });
  const pulse = 1 + 0.03 * Math.sin((localFrame / fps) * 8);
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(22, 12, 8, 0.56)',
        transform: `scale(${sc})`,
      }}
    >
      <div
        style={{
          background: '#c83e2b',
          border: '6px solid #ffd23f',
          borderRadius: 28,
          padding: '14px 44px',
          fontFamily: '"DejaVu Sans", sans-serif',
          fontWeight: 900,
          fontSize: 38,
          color: '#ffffff',
          letterSpacing: 1.5,
          marginBottom: 26,
          boxShadow: '0 12px 30px rgba(0,0,0,0.55)',
          transform: `scale(${pulse})`,
        }}
      >
        {badge}
      </div>
      <div
        style={{
          fontFamily: '"DejaVu Sans", sans-serif',
          fontWeight: 900,
          fontSize: 66,
          color: '#ffd23f',
          textAlign: 'center',
          padding: '0 54px',
          lineHeight: 1.15,
          WebkitTextStroke: '3.5px #3a2314',
          textShadow: '0 8px 20px rgba(0,0,0,0.75)',
        }}
      >
        {title}
      </div>
      <div
        style={{
          marginTop: 22,
          fontFamily: '"DejaVu Sans", sans-serif',
          fontWeight: 800,
          fontSize: 34,
          color: '#fff6e0',
          background: 'rgba(58, 35, 20, 0.88)',
          borderRadius: 18,
          padding: '12px 32px',
          border: '3px solid #e6c367',
        }}
      >
        {sub}
      </div>
    </div>
  );
};
