#!/usr/bin/env python3
"""
engine/kit/gemini_tts.py — Gemini 3.8 Flash TTS (v1beta/interactions) + Faster-Whisper Turkish Word Alignment

Supports:
  1) Single-speaker expressive Turkish storytelling with turn-level style metadata & inline vocal tags (<short pause>, <gasp>, <chuckle>, <sigh>)
  2) Multi-speaker 2-character dialogue (speech_config.speakers) in a single synthesis call
  3) Querying Google's Extended Voice Library (GET /v1beta/voices?language_code=tr-TR)
  4) Automatic 48kHz stereo 128k MP3 conversion (work/voice.mp3)
  5) Faster-Whisper Turkish word-level timestamps aligned back to clean script spelling/quotes (work/timestamps.json)

Requires:
  GEMINI_API_KEY environment variable (never commit keys into git).
"""

import argparse
import base64
import difflib
import json
import os
import re
import subprocess
import sys
from pathlib import Path
import requests

API_BASE = "https://generativelanguage.googleapis.com/v1beta"
DEFAULT_MODEL = os.environ.get("GEMINI_TTS_MODEL", "gemini-3.8-flash-tts")
DEFAULT_VOICE = os.environ.get("GEMINI_TTS_VOICE", "Sulafat")
DEFAULT_STYLE = (
    "warm, expressive Turkish storyteller, lively conversational pace, "
    "playful mystery and gentle humor, clear Turkish diction"
)


def probe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


def list_turkish_voices(api_key: str, lang: str = "tr-TR", page_size: int = 50):
    resp = requests.get(
        f"{API_BASE}/voices",
        headers={"x-goog-api-key": api_key},
        params={"language_code": lang, "page_size": page_size},
        timeout=30,
    )
    if resp.status_code != 200:
        raise RuntimeError(f"GET /v1beta/voices HTTP {resp.status_code}: {resp.text[:500]}")
    data = resp.json()
    voices = data.get("voices") or []
    print(f"[gemini_tts] Found {len(voices)} voices for {lang}:")
    for v in voices:
        vid = v.get("id") or v.get("name")
        dname = v.get("display_name") or v.get("displayName") or ""
        gender = v.get("gender") or ""
        pitch = v.get("pitch") or ""
        desc = (v.get("description") or "").replace("\n", " ")[:100]
        print(f"  - {vid} | {dname} ({gender}, pitch={pitch}) : {desc}")
    return voices


def _extract_audio_b64(body: dict) -> str:
    # Interactions API returns audio inside steps[].content[] or output_audio
    if isinstance(body.get("output_audio"), dict) and body["output_audio"].get("data"):
        return body["output_audio"]["data"]
    audio_chunks = []
    for step in body.get("steps") or []:
        if step.get("type") == "model_output":
            for item in step.get("content") or []:
                if item.get("type") == "audio" and item.get("data"):
                    audio_chunks.append(item["data"])
    if audio_chunks:
        return audio_chunks[-1]
    # Fallback: search outputs[]
    for item in body.get("outputs") or []:
        if item.get("type") == "audio" and item.get("data"):
            return item["data"]
    raise RuntimeError(f"No audio payload found in Gemini response keys={list(body.keys())}: {str(body)[:500]}")


def _clean_for_alignment(text: str) -> str:
    # Strip Gemini inline vocal tags (<short pause>, <gasp>, etc.) and ElevenLabs-style [tags]
    t = re.sub(r"<[^>]+>", " ", text)
    t = re.sub(r"\[[^\]]+\]", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    return t


def _norm_tok(s: str) -> str:
    return re.sub(r"[^a-zçğıöşü0-9]+", "", s.lower())


def align_script_to_whisper(script_text: str, whisper_words: list) -> list:
    """
    Map Whisper word timings onto the original clean Turkish script tokens so that:
    - Proper nouns (Remzi, Nermin, Şükriye, etc.) keep exact spelling
    - Quotation marks (“...”) are preserved for gold dialogue caption styling
    - Punctuation stays crisp for natural 2-3 word caption breaks
    """
    clean_tokens = _clean_for_alignment(script_text).split()
    if not clean_tokens or not whisper_words:
        return whisper_words

    src_norm = [_norm_tok(t) for t in clean_tokens]
    wh_norm = [_norm_tok(w["word"]) for w in whisper_words]

    sm = difflib.SequenceMatcher(None, src_norm, wh_norm, autojunk=False)
    aligned = []
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                w = whisper_words[j1 + k]
                aligned.append({
                    "word": clean_tokens[i1 + k],
                    "start": round(float(w["start"]), 3),
                    "end": round(float(w["end"]), 3),
                })
        elif tag == "replace":
            span_start = float(whisper_words[j1]["start"])
            span_end = float(whisper_words[j2 - 1]["end"])
            count = i2 - i1
            step = max(0.04, (span_end - span_start) / max(1, count))
            for k in range(count):
                s = span_start + k * step
                e = span_end if k == count - 1 else min(span_end, s + step)
                aligned.append({
                    "word": clean_tokens[i1 + k],
                    "start": round(s, 3),
                    "end": round(max(s + 0.03, e), 3),
                })
        elif tag == "delete":
            # Script token not caught by Whisper: interpolate tiny slice near neighbor
            ref_t = float(whisper_words[min(j1, len(whisper_words) - 1)]["start"])
            for k in range(i2 - i1):
                aligned.append({
                    "word": clean_tokens[i1 + k],
                    "start": round(ref_t, 3),
                    "end": round(ref_t + 0.08, 3),
                })
        # tag == "insert": extra hallucinated whisper token -> skip

    return aligned


def synthesize_gemini(
    api_key: str,
    model: str,
    content_items: list,
    speech_config,
    out_wav: Path,
):
    payload = {
        "model": model,
        "input": [
            {
                "type": "user_input",
                "content": content_items,
            }
        ],
        "response_format": {
            "type": "audio",
            "mime_type": "audio/wav",
            "sample_rate": 24000,
        },
        "generation_config": {
            "speech_config": speech_config,
        },
    }
    import time
    models_to_try = [model]
    if model == "gemini-3.8-flash-tts":
        models_to_try.append("gemini-3.8-flash-lite-tts")
    last_err = ""
    for mdl in models_to_try:
        payload["model"] = mdl
        for attempt in range(3):
            resp = requests.post(
                f"{API_BASE}/interactions",
                headers={
                    "x-goog-api-key": api_key,
                    "Content-Type": "application/json",
                },
                json=payload,
                timeout=180,
            )
            if resp.status_code == 200:
                audio_b64 = _extract_audio_b64(resp.json())
                out_wav.write_bytes(base64.b64decode(audio_b64))
                return
            last_err = f"Gemini TTS ({mdl}) HTTP {resp.status_code}: {resp.text[:500]}"
            if resp.status_code in (429, 500, 502, 503, 504):
                wait_s = 3 * (attempt + 1)
                print(f"[gemini_tts] {mdl} HTTP {resp.status_code}, retrying in {wait_s}s...", flush=True)
                time.sleep(wait_s)
                continue
            raise RuntimeError(last_err)
    raise RuntimeError(last_err)


def main():
    ap = argparse.ArgumentParser(description="Gemini 3.8 Flash TTS + Faster-Whisper Turkish Aligner")
    ap.add_argument("--list-voices", action="store_true", help="List available voices for --lang and exit")
    ap.add_argument("--lang", default="tr-TR", help="Language code for --list-voices")
    ap.add_argument("--script", help="Path to plain/tagged Turkish script text file")
    ap.add_argument("--turns-json", help="Path to JSON with {speakers:[{speaker,voice}], turns:[{text,speaker?,style?}]}")
    ap.add_argument("--work", help="Output work directory (writes voice.mp3 + timestamps.json)")
    ap.add_argument("--model", default=DEFAULT_MODEL)
    ap.add_argument("--voice", default=DEFAULT_VOICE)
    ap.add_argument("--style", default=DEFAULT_STYLE)
    ap.add_argument("--whisper-model", default="small", help="Faster-Whisper model size (tiny/base/small/medium)")
    ap.add_argument("--reuse", action="store_true", help="Reuse existing voice.mp3 + timestamps.json if present")
    args = ap.parse_args()

    api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if not api_key:
        sys.exit("ERROR: Set GEMINI_API_KEY environment variable first.")

    if args.list_voices:
        list_turkish_voices(api_key, args.lang)
        return

    if not args.work or (not args.script and not args.turns_json):
        ap.error("Provide --work and either --script or --turns-json (or use --list-voices).")

    work = Path(args.work)
    work.mkdir(parents=True, exist_ok=True)
    voice_mp3 = work / "voice.mp3"
    ts_json = work / "timestamps.json"

    if args.reuse and voice_mp3.exists() and ts_json.exists():
        print(f"[gemini_tts] Reusing existing {voice_mp3} & {ts_json}")
        return

    content_items = []
    full_script_parts = []
    voice_meta = args.voice

    if args.turns_json:
        cfg = json.loads(Path(args.turns_json).read_text(encoding="utf-8"))
        speakers = cfg.get("speakers")
        turns = cfg.get("turns") or []
        if not turns:
            sys.exit("ERROR: turns-json must contain a non-empty 'turns' array.")
        for t in turns:
            txt = t["text"].strip()
            full_script_parts.append(txt)
            ann = {"type": "speech_metadata"}
            if t.get("speaker"):
                ann["speaker"] = t["speaker"]
            if t.get("style"):
                ann["style"] = t["style"]
            content_items.append({"type": "text", "text": txt, "annotations": [ann]})
        if speakers and len(speakers) == 2:
            speech_config = {"speakers": speakers}
            voice_meta = speakers
        else:
            speech_config = [{"voice": cfg.get("voice", args.voice)}]
            voice_meta = cfg.get("voice", args.voice)
    else:
        raw_text = Path(args.script).read_text(encoding="utf-8").strip()
        # Convert any ElevenLabs [emotion] tags cleanly out of verbatim text
        clean_for_tts = re.sub(r"\[[^\]]+\]\s*", "", raw_text).strip()
        full_script_parts.append(clean_for_tts)
        content_items.append({
            "type": "text",
            "text": clean_for_tts,
            "annotations": [{"type": "speech_metadata", "style": args.style}],
        })
        speech_config = [{"voice": args.voice}]

    raw_wav = work / "voice_gemini_raw.wav"
    print(f"[gemini_tts] Synthesizing with {args.model} (voice={voice_meta})...")
    synthesize_gemini(api_key, args.model, content_items, speech_config, raw_wav)

    # Convert 24kHz WAV -> clean 48kHz stereo 128k MP3 for Remotion & panel consistency
    subprocess.check_call([
        "ffmpeg", "-v", "error", "-y",
        "-i", str(raw_wav),
        "-ar", "48000", "-ac", "2", "-b:a", "128k",
        str(voice_mp3),
    ])
    raw_wav.unlink(missing_ok=True)
    duration = probe_duration(voice_mp3)

    # Extract Turkish word timestamps via Faster-Whisper (decode via ffmpeg -> 16kHz float32 numpy to avoid PyAV mismatches)
    import numpy as np
    from faster_whisper import WhisperModel
    pcm_bytes = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(voice_mp3),
        "-f", "f32le", "-acodec", "pcm_f32le", "-ac", "1", "-ar", "16000", "pipe:1",
    ])
    audio_f32 = np.frombuffer(pcm_bytes, dtype=np.float32)
    wmodel = WhisperModel(args.whisper_model, device="cpu", compute_type="int8")
    segments, info = wmodel.transcribe(
        audio_f32,
        language="tr",
        word_timestamps=True,
        vad_filter=True,
    )
    whisper_words = []
    for seg in segments:
        if seg.words:
            for w in seg.words:
                txt = (w.word or "").strip()
                if txt:
                    whisper_words.append({
                        "word": txt,
                        "start": round(float(w.start), 3),
                        "end": round(float(w.end), 3),
                    })

    full_script = " ".join(full_script_parts)
    aligned_words = align_script_to_whisper(full_script, whisper_words)

    meta = {
        "provider": "gemini",
        "model": args.model,
        "voice": voice_meta,
        "duration": round(duration, 3),
        "language": info.language,
        "words": aligned_words,
    }
    ts_json.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[gemini_tts] Generated {voice_mp3.name} ({duration:.2f}s, {len(aligned_words)} aligned words)")


if __name__ == "__main__":
    main()
