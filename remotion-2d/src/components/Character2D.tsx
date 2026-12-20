import React from 'react';
import { ActorState, CharacterSpec } from '../types';

const INK = '#3a2314';

interface Props {
  spec: CharacterSpec;
  state: ActorState;
  frame: number;
  fps: number;
  isSpeakingNow: boolean;
}

/**
 * Expressive layered 2D cartoon puppet (thick warm-brown ink, eye blink, lip-sync,
 * expressive brows, hand props, sweat/blush, breathing bob).
 */
export const Character2D: React.FC<Props> = ({ spec, state, frame, fps, isSpeakingNow }) => {
  const t = frame / fps;
  const expr = state.expression || 'neutral';
  const look = state.look || 'center';
  const scale = state.scale ?? 1.0;
  const flip = state.flipX ? -1 : 1;

  // Natural periodic eye blink every ~3.4s (offset by char id hash)
  const hash = spec.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const blinkPhase = (t + (hash % 17) * 0.23) % 3.4;
  const isBlinking = expr === 'closed' || (blinkPhase > 3.24 && expr !== 'shock');

  // Subtle breathing + speaking bounce
  const bob = Math.sin(t * (state.bobSpeed ?? 3.0) + hash) * 4.5 + (isSpeakingNow && state.talking ? Math.abs(Math.sin(t * 14)) * -5 : 0);
  const headTilt = Math.sin(t * 1.8 + hash) * 2.2 + (expr === 'suspicious' ? -4 : expr === 'shock' ? 3 : 0);

  // Pupil offset by look direction
  const px = look === 'left' ? -7 : look === 'right' ? 7 : 0;
  const py = look === 'up' ? -6 : look === 'down' ? 6 : 0;

  // Lip-sync mouth openness
  const mouthOpen =
    state.talking && isSpeakingNow ? 0.35 + 0.65 * Math.abs(Math.sin(t * 22 + hash)) : 0;

  const patId = `pat_${spec.id}_${hash}`;

  return (
    <g transform={`translate(${state.x}, ${state.y + bob}) scale(${scale * flip}, ${scale})`}>
      <defs>
        {spec.outfitPattern === 'stripes' && (
          <pattern id={patId} width={22} height={22} patternUnits="userSpaceOnUse">
            <rect width={22} height={22} fill={spec.outfitColor} />
            <rect width={10} height={22} fill={spec.outfitAccent} />
          </pattern>
        )}
        {spec.outfitPattern === 'polka' && (
          <pattern id={patId} width={30} height={30} patternUnits="userSpaceOnUse">
            <rect width={30} height={30} fill={spec.outfitColor} />
            <circle cx={15} cy={15} r={5} fill={spec.outfitAccent} />
          </pattern>
        )}
        {spec.outfitPattern === 'plaid' && (
          <pattern id={patId} width={32} height={32} patternUnits="userSpaceOnUse">
            <rect width={32} height={32} fill={spec.outfitColor} />
            <rect width={8} height={32} fill={spec.outfitAccent} opacity={0.55} />
            <rect width={32} height={8} fill={spec.outfitAccent} opacity={0.55} />
          </pattern>
        )}
      </defs>

      {/* ── TORSO / SHOULDERS ── */}
      <g>
        <path
          d="M -135 280 L -128 85 Q -120 12 -52 0 L 52 0 Q 120 12 128 85 L 135 280 Z"
          fill={
            spec.outfitPattern === 'stripes' ||
            spec.outfitPattern === 'polka' ||
            spec.outfitPattern === 'plaid'
              ? `url(#${patId})`
              : spec.outfitColor
          }
          stroke={INK}
          strokeWidth={7}
          strokeLinejoin="round"
        />

        {/* Optional vest or apron overlay */}
        {spec.outfitPattern === 'vest' && (
          <path
            d="M -98 280 L -94 30 L -32 8 L 0 92 L 32 8 L 94 30 L 98 280 Z"
            fill={spec.outfitAccent}
            stroke={INK}
            strokeWidth={6}
          />
        )}
        {spec.outfitPattern === 'apron' && (
          <path
            d="M -78 280 L -70 70 L 70 70 L 78 280 Z"
            fill={spec.outfitAccent}
            stroke={INK}
            strokeWidth={6}
          />
        )}

        {/* Retro rounded collar */}
        <path
          d="M -46 2 Q -72 52 -18 68 Q -4 34 0 18 Q 4 34 18 68 Q 72 52 46 2 Z"
          fill={spec.collarColor || '#f2e8cf'}
          stroke={INK}
          strokeWidth={6}
          strokeLinejoin="round"
        />
        {/* Neck */}
        <rect x={-24} y={-44} width={48} height={54} rx={14} fill={spec.skin} stroke={INK} strokeWidth={6} />
      </g>

      {/* ── HEAD GROUP (with subtle tilt) ── */}
      <g transform={`translate(0, -148) rotate(${headTilt})`}>
        {/* Back hair (for bun / wavy / bob / scarf) */}
        {spec.hairStyle === 'bun' && (
          <g>
            <circle cx={6} cy={-160} r={54} fill={spec.hairColor} stroke={INK} strokeWidth={7} />
            <path d="M -18 -164 Q 8 -188 30 -158 Q 10 -140 -12 -156" fill="none" stroke={INK} strokeWidth={4} opacity={0.45} />
            <ellipse cx={0} cy={-10} rx={124} ry={130} fill={spec.hairColor} stroke={INK} strokeWidth={7} />
          </g>
        )}
        {spec.hairStyle === 'wavy' && (
          <path
            d="M -126 -18 Q -136 95 -96 142 L 96 142 Q 136 95 126 -18 Q 124 -138 0 -138 Q -124 -138 -126 -18 Z"
            fill={spec.hairColor}
            stroke={INK}
            strokeWidth={7}
          />
        )}
        {spec.hairStyle === 'bob' && (
          <path
            d="M -126 -15 Q -132 78 -90 105 L 90 105 Q 132 78 126 -15 Q 122 -136 0 -136 Q -122 -136 -126 -15 Z"
            fill={spec.hairColor}
            stroke={INK}
            strokeWidth={7}
          />
        )}
        {spec.hairStyle === 'scarf' && (
          <path
            d="M -126 120 Q -134 -138 0 -142 Q 134 -138 126 120 Q 52 152 0 132 Q -52 152 -126 120 Z"
            fill={spec.hairColor}
            stroke={INK}
            strokeWidth={7}
          />
        )}

        {/* Ears */}
        <circle cx={-102} cy={12} r={22} fill={spec.skin} stroke={INK} strokeWidth={6} />
        <circle cx={102} cy={12} r={22} fill={spec.skin} stroke={INK} strokeWidth={6} />
        {spec.earrings && (
          <>
            <circle cx={-102} cy={32} r={7} fill="#ffd23f" stroke={INK} strokeWidth={3} />
            <circle cx={102} cy={32} r={7} fill="#ffd23f" stroke={INK} strokeWidth={3} />
          </>
        )}

        {/* Face oval */}
        <rect x={-102} y={-112} width={204} height={224} rx={96} fill={spec.skin} stroke={INK} strokeWidth={7} />

        {/* Rosy retro cheek blush */}
        {(spec.blush ?? true) && (
          <>
            <ellipse cx={-60} cy={32} rx={22} ry={12} fill="#e07a6b" opacity={0.35} />
            <ellipse cx={60} cy={32} rx={22} ry={12} fill="#e07a6b" opacity={0.35} />
          </>
        )}

        {/* Beard (optional) */}
        {spec.beard && (
          <path
            d="M -94 34 Q -84 114 0 120 Q 84 114 94 34 Q 58 64 0 60 Q -58 64 -94 34 Z"
            fill={spec.hairColor}
            stroke={INK}
            strokeWidth={6}
            opacity={0.92}
          />
        )}

        {/* Front hair bangs */}
        {(spec.hairStyle === 'bun' || spec.hairStyle === 'wavy' || spec.hairStyle === 'bob') && (
          <path
            d="M -104 -18 Q -108 -124 0 -124 Q 108 -124 104 -18 Q 62 -74 0 -86 Q -52 -66 -104 -18 Z"
            fill={spec.hairColor}
            stroke={INK}
            strokeWidth={6}
            strokeLinejoin="round"
          />
        )}
        {spec.hairStyle === 'short' && (
          <path
            d="M -104 -26 Q -114 -128 -18 -134 Q 44 -146 96 -96 Q 112 -64 104 -24 Q 64 -76 -12 -74 Q -68 -74 -104 -26 Z"
            fill={spec.hairColor}
            stroke={INK}
            strokeWidth={6}
            strokeLinejoin="round"
          />
        )}
        {spec.hairStyle === 'curly' && (
          <g fill={spec.hairColor} stroke={INK} strokeWidth={6}>
            <circle cx={-66} cy={-94} r={38} />
            <circle cx={-12} cy={-114} r={42} />
            <circle cx={46} cy={-104} r={40} />
            <circle cx={82} cy={-66} r={30} />
            <circle cx={-88} cy={-56} r={28} />
          </g>
        )}

        {/* ── EYES ── */}
        {[-38, 38].map((ex, i) => {
          const isLeft = i === 0;
          return (
            <g key={ex} transform={`translate(${ex}, -12)`}>
              {isBlinking ? (
                <path d="M -22 4 Q 0 18 22 4" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
              ) : (
                <>
                  <ellipse cx={0} cy={0} rx={24} ry={expr === 'shock' ? 28 : 24} fill="#ffffff" stroke={INK} strokeWidth={5.5} />
                  <circle cx={px} cy={py} r={expr === 'shock' ? 8 : 11} fill={INK} />
                  <circle cx={px - 4} cy={py - 4} r={3.5} fill="#ffffff" />
                  {/* Upper eyelid for suspicious / angry / sad */}
                  {(expr === 'suspicious' || expr === 'smug') && (
                    <path d="M -26 -24 L 26 -24 L 26 -4 L -26 -4 Z" fill={spec.skin} stroke={INK} strokeWidth={5} />
                  )}
                  {expr === 'angry' && (
                    <path
                      d={isLeft ? 'M -26 -26 L 26 -26 L 26 2 L -26 -14 Z' : 'M -26 -26 L 26 -26 L 26 -14 L -26 2 Z'}
                      fill={spec.skin}
                      stroke={INK}
                      strokeWidth={5}
                    />
                  )}
                </>
              )}
            </g>
          );
        })}

        {/* Round glasses (optional) */}
        {spec.glasses && (
          <g stroke={INK} strokeWidth={5} fill="none">
            <circle cx={-38} cy={-12} r={32} />
            <circle cx={38} cy={-12} r={32} />
            <line x1={-6} y1={-12} x2={6} y2={-12} />
          </g>
        )}

        {/* ── EYEBROWS ── */}
        {[-38, 38].map((bx, i) => {
          const left = i === 0;
          let d = `M ${bx - 24} -48 Q ${bx} -58 ${bx + 24} -48`;
          if (expr === 'angry') {
            d = left ? `M ${bx - 24} -58 L ${bx + 22} -40` : `M ${bx - 22} -40 L ${bx + 24} -58`;
          } else if (expr === 'shock') {
            d = `M ${bx - 24} -62 Q ${bx} -76 ${bx + 24} -62`;
          } else if (expr === 'sad') {
            d = left ? `M ${bx - 24} -42 L ${bx + 22} -58` : `M ${bx - 22} -58 L ${bx + 24} -42`;
          } else if (expr === 'suspicious') {
            d = left ? `M ${bx - 24} -46 L ${bx + 24} -46` : `M ${bx - 22} -56 Q ${bx} -68 ${bx + 24} -54`;
          }
          return <path key={`eb${i}`} d={d} fill="none" stroke={INK} strokeWidth={6.5} strokeLinecap="round" />;
        })}

        {/* Cute retro nose */}
        <path d="M -4 8 Q 14 18 -2 28" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />

        {/* Classic Turkish mustache (optional) */}
        {spec.mustache && (
          <path
            d="M -46 52 Q -28 32 0 42 Q 28 32 46 52 Q 24 62 0 54 Q -24 62 -46 52 Z"
            fill={spec.hairColor}
            stroke={INK}
            strokeWidth={5}
            strokeLinejoin="round"
          />
        )}

        {/* ── MOUTH (lip-sync + expressions) ── */}
        <g transform="translate(0, 62)">
          {mouthOpen > 0.15 ? (
            <ellipse
              cx={0}
              cy={4}
              rx={18 + mouthOpen * 8}
              ry={7 + mouthOpen * 16}
              fill="#8c2d2d"
              stroke={INK}
              strokeWidth={5.5}
            />
          ) : expr === 'happy' || expr === 'smug' ? (
            <path d="M -26 -2 Q 0 22 26 -2" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
          ) : expr === 'angry' || expr === 'sad' ? (
            <path d="M -22 10 Q 0 -8 22 10" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
          ) : expr === 'shock' ? (
            <ellipse cx={0} cy={4} rx={15} ry={20} fill="#8c2d2d" stroke={INK} strokeWidth={5.5} />
          ) : (
            <line x1={-18} y1={4} x2={18} y2={4} stroke={INK} strokeWidth={6} strokeLinecap="round" />
          )}
        </g>

        {/* Sweat drop */}
        {state.sweat && (
          <path
            d={`M 90 ${-45 + ((t * 40) % 24)} Q 102 ${-25 + ((t * 40) % 24)} 90 ${-18 + ((t * 40) % 24)} Q 78 ${-25 + ((t * 40) % 24)} 90 ${-45 + ((t * 40) % 24)} Z`}
            fill="#74c0fc"
            stroke={INK}
            strokeWidth={4}
          />
        )}

        {/* Comic anger vein */}
        {state.angerVein && (
          <g transform={`translate(76, -86) scale(${1 + 0.12 * Math.sin(t * 14)})`} stroke="#d63031" strokeWidth={6} fill="none" strokeLinecap="round">
            <path d="M -12 -4 Q -4 -4 -4 -12" />
            <path d="M 12 -4 Q 4 -4 4 -12" />
            <path d="M -12 4 Q -4 4 -4 12" />
            <path d="M 12 4 Q 4 4 4 12" />
          </g>
        )}
      </g>

      {/* ── FOREGROUND HAND + PROP ── */}
      {state.prop && state.prop !== 'none' && (
        <g transform={`translate(56, ${118 - (state.armRaise ?? 0) * 65})`}>
          {state.prop === 'phone' && (
            <g transform="rotate(-8)">
              <rect x={-34} y={-68} width={68} height={116} rx={12} fill="#2b555a" stroke={INK} strokeWidth={6} />
              <circle cx={-12} cy={-46} r={6} fill="#9ed0d4" />
              <circle cx={4} cy={-46} r={6} fill="#9ed0d4" />
              {/* Hand fingers wrapping phone */}
              <rect x={-10} y={-4} width={48} height={46} rx={16} fill={spec.skin} stroke={INK} strokeWidth={5.5} />
            </g>
          )}
          {state.prop === 'tea' && (
            <g>
              <path d="M -20 -48 Q -10 -12 -22 18 Q 0 26 22 18 Q 10 -12 20 -48 Z" fill="#f9f3e3" stroke={INK} strokeWidth={5.5} />
              <path d="M -15 -26 Q -10 -8 -18 14 Q 0 20 18 14 Q 10 -8 15 -26 Z" fill="#a83422" />
              <circle cx={18} cy={0} r={16} fill={spec.skin} stroke={INK} strokeWidth={5} />
            </g>
          )}
          {state.prop === 'envelope' && (
            <g transform="rotate(6)">
              <rect x={-52} y={-34} width={104} height={68} rx={6} fill="#f6ecd2" stroke={INK} strokeWidth={5.5} />
              <path d="M -52 -34 L 0 6 L 52 -34" fill="none" stroke={INK} strokeWidth={5} />
              <circle cx={0} cy={6} r={11} fill="#c83e2b" stroke={INK} strokeWidth={4} />
            </g>
          )}
          {state.prop === 'key' && (
            <g transform="rotate(-24)">
              <circle cx={-28} cy={0} r={20} fill="#e8be52" stroke={INK} strokeWidth={5.5} />
              <rect x={-10} y={-7} width={64} height={14} rx={4} fill="#e8be52" stroke={INK} strokeWidth={5} />
              <rect x={30} y={6} width={10} height={16} fill="#e8be52" stroke={INK} strokeWidth={4} />
              <rect x={44} y={6} width={10} height={12} fill="#e8be52" stroke={INK} strokeWidth={4} />
            </g>
          )}
          {state.prop === 'note' && (
            <g transform="rotate(-6)">
              <rect x={-44} y={-52} width={88} height={104} rx={6} fill="#fff4c4" stroke={INK} strokeWidth={5.5} />
              <line x1={-28} y1={-24} x2={28} y2={-24} stroke={INK} strokeWidth={4.5} strokeLinecap="round" />
              <line x1={-28} y1={-2} x2={24} y2={-2} stroke={INK} strokeWidth={4.5} strokeLinecap="round" />
              <line x1={-28} y1={20} x2={14} y2={20} stroke="#c83e2b" strokeWidth={5} strokeLinecap="round" />
            </g>
          )}
          {state.prop === 'mug' && (
            <g>
              <rect x={-26} y={-34} width={52} height={64} rx={8} fill="#e8dfd0" stroke={INK} strokeWidth={5.5} />
              <path d="M 26 -20 Q 48 -20 48 0 Q 48 18 26 18" fill="none" stroke={INK} strokeWidth={6} />
            </g>
          )}
          {state.prop === 'magnifying' && (
            <g transform="rotate(-20)">
              <circle cx={0} cy={-26} r={34} fill="#bfe6f5" fillOpacity={0.65} stroke={INK} strokeWidth={7} />
              <line x1={0} y1={8} x2={0} y2={62} stroke="#7a4b2a" strokeWidth={12} strokeLinecap="round" />
              <line x1={0} y1={8} x2={0} y2={62} stroke={INK} strokeWidth={4} strokeLinecap="round" />
            </g>
          )}
        </g>
      )}
    </g>
  );
};
