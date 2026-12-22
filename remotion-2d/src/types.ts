export type Expression =
  | 'neutral'
  | 'happy'
  | 'angry'
  | 'suspicious'
  | 'shock'
  | 'sad'
  | 'smug'
  | 'closed';

export type LookDir = 'center' | 'left' | 'right' | 'up' | 'down';

export type HairStyle = 'bun' | 'short' | 'wavy' | 'bob' | 'curly' | 'scarf' | 'bald';

export type OutfitPattern = 'solid' | 'stripes' | 'polka' | 'plaid' | 'vest' | 'apron';

export type PropKind =
  | 'none'
  | 'phone'
  | 'tea'
  | 'envelope'
  | 'key'
  | 'mug'
  | 'note'
  | 'magnifying';

export interface CharacterSpec {
  id: string;
  name: string;
  skin: string;
  hairStyle: HairStyle;
  hairColor: string;
  outfitColor: string;
  outfitAccent: string;
  outfitPattern: OutfitPattern;
  collarColor?: string;
  mustache?: boolean;
  beard?: boolean;
  glasses?: boolean;
  earrings?: boolean;
  blush?: boolean;
}

export interface ActorState {
  id: string;
  x: number; // 0..1080
  y: number; // baseline Y
  scale?: number;
  flipX?: boolean;
  expression?: Expression;
  look?: LookDir;
  talking?: boolean;
  sweat?: boolean;
  angerVein?: boolean;
  prop?: PropKind;
  armRaise?: number; // 0..1
  bobSpeed?: number;
}

export interface GaugeSpec {
  label?: string;
  from: number; // 0..1 (0 = green happy, 0.5 = yellow neutral, 1 = red furious/danger)
  to: number;
  x?: number;
  y?: number;
  scale?: number;
}

export interface ThoughtSpec {
  x: number;
  y: number;
  text: string;
  emoji?: string;
}

export interface PhonePopupSpec {
  header: string;
  message: string;
  sub?: string;
  accent?: string;
}

export type BackdropKind =
  | 'mutfak'
  | 'salon'
  | 'koridor'
  | 'apartman'
  | 'yatak_odasi'
  | 'vapur_iskele'
  | 'vapur_kamarasi'
  | 'vapur_masa'
  | 'kadikoy_gece'
  | 'cay_bahcesi'
  | 'asansor'
  | 'balkon'
  | 'komurluk'
  | 'custom';

export type AtmosphereKind = 'none' | 'dust' | 'night_glow' | 'steam' | 'sunbeams' | 'rain' | 'sparkles';

export interface SceneSpec {
  id: string;
  note?: string;
  anchor?: string;
  fallback_frac?: number;
  t0: number;
  t1: number;
  backdrop: BackdropKind;
  bgImage?: string;
  atmosphere?: AtmosphereKind;
  hideForeground?: boolean;
  camZoomA?: number;
  camZoomB?: number;
  camX_A?: number;
  camX_B?: number;
  camY_A?: number;
  camY_B?: number;
  actors: ActorState[];
  gauge?: GaugeSpec;
  thought?: ThoughtSpec;
  phonePopup?: PhonePopupSpec;
  cliffhanger?: {
    badge: string;
    title: string;
    sub: string;
  };
  flash?: boolean;
}

export interface CaptionChunk {
  text: string;
  start: number;
  end: number;
  isDialogue?: boolean;
}

export interface WordTiming {
  word: string;
  start: number;
  end: number;
}

export interface RetroEpisodeProps {
  slug: string;
  seriesTag?: string; // e.g. "BÖLÜM 1 / 2"
  durationSec: number;
  fps: number;
  audioSrc?: string; // staticFile path inside public/
  characters: CharacterSpec[];
  scenes: SceneSpec[];
  captions: CaptionChunk[];
  words: WordTiming[];
}
