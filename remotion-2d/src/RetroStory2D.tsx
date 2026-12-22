import React from 'react';
import { AbsoluteFill, Audio, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { AtmosphereOverlay } from './components/Atmosphere';
import { Backdrop2D, Foreground2D } from './components/Backdrops';
import { Character2D } from './components/Character2D';
import { Subtitles2D } from './components/Subtitles';
import { CliffhangerBanner, PhonePopup, ThoughtBubble, WallGauge } from './components/VisualGags';
import { RetroEpisodeProps } from './types';

export const RetroStory2D: React.FC<RetroEpisodeProps> = ({
  seriesTag,
  audioSrc,
  characters,
  scenes,
  captions,
  words,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const scene = scenes.find((s) => t >= s.t0 && t < s.t1) || scenes[scenes.length - 1];
  const localT = Math.max(0, t - scene.t0);
  const localFrame = Math.floor(localT * fps);
  const dur = Math.max(0.05, scene.t1 - scene.t0);
  const p = Math.min(1, localT / dur);

  // Smooth camera zoom & pan + subtle organic handheld sway (0 freeze frames guaranteed)
  const zoom = interpolate(p, [0, 1], [scene.camZoomA ?? 1.02, scene.camZoomB ?? 1.1]);
  const swayX = Math.sin(t * 0.85) * 4.5;
  const swayY = Math.cos(t * 0.65) * 3.5;
  const camX = interpolate(p, [0, 1], [scene.camX_A ?? 0, scene.camX_B ?? 0]) + swayX;
  const camY = interpolate(p, [0, 1], [scene.camY_A ?? 0, scene.camY_B ?? 0]) + swayY;

  // Real word-level speech detection for accurate lip-sync
  const isSpeakingNow = words.some((w) => t >= w.start && t <= w.end + 0.05);

  const charMap = Object.fromEntries(characters.map((c) => [c.id, c]));
  const hasCustomBg = Boolean(scene.bgImage);

  return (
    <AbsoluteFill style={{ backgroundColor: '#2a1a10', overflow: 'hidden' }}>
      {audioSrc && <Audio src={staticFile(audioSrc)} />}

      {/* Camera-transformed 2D animated stage */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate(${camX}px, ${camY}px) scale(${zoom})`,
          transformOrigin: '50% 48%',
        }}
      >
        {hasCustomBg ? (
          <Img
            src={staticFile(scene.bgImage!)}
            style={{
              position: 'absolute',
              inset: 0,
              width: 1080,
              height: 1920,
              objectFit: 'cover',
            }}
          />
        ) : (
          <Backdrop2D
            kind={scene.backdrop === 'custom' ? 'salon' : scene.backdrop}
            frame={frame}
            fps={fps}
            hideLamp={Boolean(scene.gauge)}
          />
        )}

        {/* Animated atmospheric particles / lighting matching the story scene */}
        <AtmosphereOverlay kind={scene.atmosphere} frame={frame} fps={fps} />

        {/* Layered 2D Puppet Characters & Gauge */}
        {(scene.actors.length > 0 || scene.gauge) && (
          <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
            {scene.gauge && <WallGauge spec={scene.gauge} localFrame={localFrame} fps={fps} />}

            {scene.actors.map((act) => {
              const spec = charMap[act.id];
              if (!spec) return null;
              return (
                <Character2D
                  key={act.id}
                  spec={spec}
                  state={act}
                  frame={frame}
                  fps={fps}
                  isSpeakingNow={isSpeakingNow}
                />
              );
            })}
          </svg>
        )}

        {/* Foreground table / counter / blanket occlusion (skipped for custom full-scene art) */}
        {!hasCustomBg && !scene.hideForeground && scene.backdrop !== 'custom' && (
          <Foreground2D kind={scene.backdrop} />
        )}

        {/* Top-layer visual gags (thought bubble & phone close-up above scene) */}
        {(scene.thought || scene.phonePopup) && (
          <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
            {scene.thought && <ThoughtBubble spec={scene.thought} localFrame={localFrame} fps={fps} />}
            {scene.phonePopup && <PhonePopup spec={scene.phonePopup} localFrame={localFrame} fps={fps} />}
          </svg>
        )}
      </div>

      {/* Subtle warm vintage vignette & storybook paper tone */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse at 50% 45%, rgba(255,244,214,0.03) 48%, rgba(42,22,10,0.42) 100%)',
        }}
      />

      {/* Scene cut warm flash */}
      {scene.flash && localT < 0.14 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: '#fff8e7',
            opacity: (1 - localT / 0.14) * 0.55,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Optional top-left serialized badge ("BÖLÜM 1 / 2") */}
      {seriesTag && (
        <div
          style={{
            position: 'absolute',
            top: 86,
            left: 56,
            background: 'rgba(58, 35, 20, 0.86)',
            border: '4px solid #ffd23f',
            borderRadius: 20,
            padding: '8px 24px',
            fontFamily: '"DejaVu Sans", sans-serif',
            fontWeight: 900,
            fontSize: 28,
            color: '#ffd23f',
            letterSpacing: 1,
            boxShadow: '0 6px 14px rgba(0,0,0,0.35)',
          }}
        >
          {seriesTag}
        </div>
      )}

      {/* Cliffhanger finale banner for Part 1 endings */}
      {scene.cliffhanger && (
        <CliffhangerBanner
          badge={scene.cliffhanger.badge}
          title={scene.cliffhanger.title}
          sub={scene.cliffhanger.sub}
          localFrame={localFrame}
          fps={fps}
        />
      )}

      {/* Rounded white/gold Turkish subtitles */}
      <Subtitles2D captions={captions} currentTime={t} frame={frame} fps={fps} />
    </AbsoluteFill>
  );
};
