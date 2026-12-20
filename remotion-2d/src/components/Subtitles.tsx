import React from 'react';
import { spring } from 'remotion';
import { CaptionChunk } from '../types';

interface Props {
  captions: CaptionChunk[];
  currentTime: number;
  frame: number;
  fps: number;
}

/**
 * Exact cizgiselteyze-inspired rounded bold captions:
 * - Lower-middle safe zone (~23% from bottom)
 * - White (#FFFFFF) for narrator, warm gold (#FFD23F) for quoted character dialogue
 * - Thick dark warm-brown outline (#3a2314) + crisp drop shadow
 */
export const Subtitles2D: React.FC<Props> = ({ captions, currentTime, frame, fps }) => {
  const active = captions.find((c) => currentTime >= c.start && currentTime < c.end);
  if (!active) return null;

  const startFrame = Math.floor(active.start * fps);
  const pop = spring({
    frame: Math.max(0, frame - startFrame),
    fps,
    config: { damping: 14, stiffness: 220 },
  });
  const scale = 0.88 + 0.12 * pop;

  return (
    <div
      style={{
        position: 'absolute',
        left: 64,
        right: 64,
        bottom: 430,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          transform: `scale(${scale})`,
          textAlign: 'center',
          fontFamily: '"DejaVu Sans", sans-serif',
          fontWeight: 900,
          fontSize: 58,
          lineHeight: 1.22,
          color: active.isDialogue ? '#ffd23f' : '#ffffff',
          paintOrder: 'stroke fill',
          WebkitTextStroke: '14px #3a2314',
          filter: 'drop-shadow(0px 7px 6px rgba(34, 18, 10, 0.72))',
          whiteSpace: 'pre-wrap',
        }}
      >
        {active.text}
      </div>
    </div>
  );
};
