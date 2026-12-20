#!/usr/bin/env python3
"""
Faster-Whisper Turkish Word-Timestamp Extractor for Remotion 2D Engine.
Usage:
  python3 remotion-2d/scripts/transcribe_whisper.py --audio voice.mp3 --out timestamps.json --model small
"""
import argparse, json, subprocess
from pathlib import Path
from faster_whisper import WhisperModel


def get_duration(audio_path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1", str(audio_path),
        ],
        text=True,
    ).strip()
    return float(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--audio", required=True, help="Input audio/video file")
    ap.add_argument("--out", required=True, help="Output timestamps.json path")
    ap.add_argument("--model", default="small", help="Whisper model size (tiny/base/small/medium)")
    ap.add_argument("--lang", default="tr")
    args = ap.parse_args()

    audio_path = Path(args.audio)
    model = WhisperModel(args.model, device="cpu", compute_type="int8")
    segments, info = model.transcribe(
        str(audio_path),
        language=args.lang,
        word_timestamps=True,
        vad_filter=True,
    )

    words = []
    full_text_parts = []
    for seg in segments:
        full_text_parts.append(seg.text.strip())
        if seg.words:
            for w in seg.words:
                txt = (w.word or "").strip()
                if txt:
                    words.append({
                        "word": txt,
                        "start": round(float(w.start), 3),
                        "end": round(float(w.end), 3),
                    })

    dur = get_duration(audio_path)
    payload = {
        "duration": round(dur, 3),
        "language": info.language,
        "text": " ".join(full_text_parts).strip(),
        "words": words,
    }
    Path(args.out).write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[faster-whisper] {len(words)} words, {dur:.2f}s -> {args.out}")


if __name__ == "__main__":
    main()
