import React from 'react';
import { Composition } from 'remotion';
import { RetroStory2D } from './RetroStory2D';
import { RetroEpisodeProps } from './types';

const defaultProps: RetroEpisodeProps = {
  slug: 'demo_retro_2d',
  seriesTag: 'BÖLÜM 1 / 2',
  durationSec: 4,
  fps: 30,
  characters: [
    {
      id: 'kerem',
      name: 'Kerem',
      skin: '#e6b898',
      hairStyle: 'short',
      hairColor: '#4a2e1b',
      outfitColor: '#e8e2d0',
      outfitAccent: '#4a6b8a',
      outfitPattern: 'stripes',
      mustache: true,
    },
    {
      id: 'selin',
      name: 'Selin',
      skin: '#efc2a4',
      hairStyle: 'bun',
      hairColor: '#59331e',
      outfitColor: '#b83c2a',
      outfitAccent: '#f2d492',
      outfitPattern: 'polka',
      earrings: true,
    },
  ],
  scenes: [
    {
      id: 's0',
      t0: 0,
      t1: 4,
      backdrop: 'mutfak',
      camZoomA: 1.0,
      camZoomB: 1.06,
      gauge: { label: 'ŞÜPHE SKALASI', from: 0.15, to: 0.88, x: 540, y: 270, scale: 1.0 },
      actors: [
        { id: 'kerem', x: 270, y: 1090, scale: 1.05, expression: 'shock', look: 'right', talking: true, prop: 'phone', sweat: true },
        { id: 'selin', x: 800, y: 1090, scale: 1.05, expression: 'suspicious', look: 'left', prop: 'tea' },
      ],
    },
  ],
  captions: [
    { text: 'Apartmandaki gizemli', start: 0.0, end: 2.0, isDialogue: false },
    { text: '“Bunu kim bıraktı?”', start: 2.0, end: 4.0, isDialogue: true },
  ],
  words: [
    { word: 'Apartmandaki', start: 0.1, end: 0.9 },
    { word: 'gizemli', start: 1.0, end: 1.8 },
    { word: 'Bunu', start: 2.0, end: 2.5 },
    { word: 'kim', start: 2.6, end: 3.0 },
    { word: 'bıraktı', start: 3.1, end: 3.8 },
  ],
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="RetroStory2D"
      component={RetroStory2D as unknown as React.FC<Record<string, unknown>>}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={120}
      defaultProps={defaultProps as unknown as Record<string, unknown>}
      calculateMetadata={({ props }) => {
        const p = props as unknown as RetroEpisodeProps;
        const fps = Number(p.fps || 30);
        const dur = Number(p.durationSec || 4);
        return {
          fps,
          durationInFrames: Math.max(30, Math.round(dur * fps)),
          width: 1080,
          height: 1920,
        };
      }}
    />
  );
};
