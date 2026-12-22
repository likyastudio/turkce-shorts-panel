#!/usr/bin/env python3
"""
AKILALMAZ Warm Retro 2D Story Engine Orchestrator (Remotion + Faster-Whisper + ElevenLabs)
Supports:
  1) ElevenLabs eleven_v4 TTS (default) OR external user audio (--audio path.mp3 -> Faster-Whisper)
  2) Word-aligned scene cuts + lip-sync + cizgiselteyze-style white/gold captions
  3) Warm Turkish acoustic/comedy-suspense procedural BGM + SFX + loudnorm -14 LUFS
  4) Remotion 1080x1920 30fps MP4 render + QA (0 freeze/black, ebur128, 6x4 qa_sheet.jpg)
  5) Optional --sync-panel into files/<slug>/ & videos.json
"""
import argparse, copy, json, math, os, re, shutil, subprocess, sys, wave
from datetime import datetime, timezone
from pathlib import Path
import numpy as np

REPO = Path(__file__).resolve().parent.parent.parent
REMOTION_DIR = REPO / "remotion-2d"
KIT = REPO / "engine" / "kit"


def _norm(s: str) -> str:
    return re.sub(r"[^a-zçğıöşü0-9]+", " ", s.lower()).strip()


def find_anchor_time(words, phrase: str, start_idx: int = 0):
    target = _norm(phrase).split()
    if not target:
        return None, start_idx
    wn = [_norm(w["word"]) for w in words]
    n = len(target)
    for i in range(start_idx, len(wn) - n + 1):
        if all(wn[i + k].startswith(target[k]) or target[k].startswith(wn[i + k]) for k in range(n)):
            return float(words[i]["start"]), i + 1
    for i in range(start_idx, len(wn)):
        if wn[i].startswith(target[0]):
            return float(words[i]["start"]), i + 1
    return None, start_idx


def build_captions(words, max_words=3, max_chars=24):
    """Group word timings into punchy 2-3 word chunks; detect quoted dialogue for gold tint."""
    chunks = []
    cur = []
    in_quote = False

    def flush(is_dlg):
        nonlocal cur
        if not cur:
            return
        text = " ".join(w["word"] for w in cur)
        chunks.append({
            "text": text,
            "start": round(float(cur[0]["start"]), 3),
            "end": round(float(cur[-1]["end"]) + 0.08, 3),
            "isDialogue": is_dlg,
        })
        cur = []

    cur_is_dlg = False
    for w in words:
        tok = w["word"]
        starts_q = any(ch in tok for ch in ('"', '“')) and not in_quote
        ends_q = any(ch in tok for ch in ('"', '”')) and (in_quote or tok.count('"') >= 2 or ('“' in tok and '”' in tok))

        if starts_q and cur:
            flush(cur_is_dlg)
            in_quote = True
            cur_is_dlg = True
        elif starts_q:
            in_quote = True
            cur_is_dlg = True
        elif not cur:
            cur_is_dlg = in_quote

        cur.append(w)
        text_now = " ".join(x["word"] for x in cur)
        hard_break = tok.endswith((".", "!", "?", ":", "”", '"'))

        if ends_q:
            flush(True)
            in_quote = False
            cur_is_dlg = False
        elif len(cur) >= max_words or len(text_now) >= max_chars or hard_break:
            flush(cur_is_dlg)

    flush(cur_is_dlg)
    # Prevent overlap between consecutive captions
    for i in range(len(chunks) - 1):
        if chunks[i]["end"] > chunks[i + 1]["start"]:
            chunks[i]["end"] = chunks[i + 1]["start"]
    return chunks


def synthesize_retro_bgm(duration: float, scene_cuts, sfx_events, out_wav: Path, mood="mystery_comedy", seed=42):
    sr = 48000
    n = int(sr * duration)
    t = np.arange(n, dtype=np.float32) / sr
    rng = np.random.default_rng(seed)

    # Warm retro pizzicato / cozy Turkish comedic-mystery groove (A minor -> F -> Dm -> E)
    bpm = 108.0 if mood == "mystery_comedy" else 118.0
    beat = 60.0 / bpm
    bar = beat * 4
    roots = np.array([110.0, 87.31, 146.83, 82.41], dtype=np.float32)
    mel_notes = np.array([440.0, 523.25, 493.88, 392.0, 349.23, 392.0, 440.0, 329.63], dtype=np.float32)

    b_idx = (t / bar).astype(int)
    f_bass = roots[b_idx % 4]
    b_pos = (t % beat) / beat
    bass_env = np.exp(-b_pos * 6.5)
    bass = np.sin(2 * np.pi * f_bass * t) * bass_env * 0.50

    # Gentle plucked marimba/oud-like melody on 8th notes
    eighth = beat / 2.0
    e_idx = (t / eighth).astype(int)
    e_pos = (t % eighth) / eighth
    f_mel = mel_notes[(e_idx + seed) % len(mel_notes)]
    mel_env = np.exp(-e_pos * 9.0) * (((e_idx % 4) != 3).astype(np.float32))
    mel = (np.sin(2 * np.pi * f_mel * t) + 0.35 * np.sin(4 * np.pi * f_mel * t)) * mel_env * 0.24

    # Soft brushed snare groove
    snare_mask = ((t % (beat * 2)) > beat).astype(np.float32) * np.exp(-((t % beat) / beat) * 18.0)
    snare = rng.normal(0, 0.08, n).astype(np.float32) * snare_mask

    bgm = (bass + mel + snare) * (10 ** (-14.0 / 20.0))

    def add_sfx(t0, sig, gain=0.45):
        i0 = int(t0 * sr)
        i1 = min(n, i0 + len(sig))
        if 0 <= i0 < n and i1 > i0:
            bgm[i0:i1] += sig[: i1 - i0] * gain

    # Soft cartoon whoosh on scene cuts
    w_len = int(0.18 * sr)
    wt = np.arange(w_len, dtype=np.float32) / sr
    whoosh = rng.normal(0, 1, w_len).astype(np.float32) * np.sin(np.pi * wt / 0.18) * np.exp(-wt * 7.0)
    for ct in scene_cuts:
        add_sfx(ct, whoosh, gain=0.18)

    # Named SFX cues (ping, gauge, sting, pop)
    for ev in sfx_events:
        kind = ev.get("kind", "pop")
        t0 = float(ev["t"])
        if kind == "ping":
            L = int(0.28 * sr)
            et = np.arange(L, dtype=np.float32) / sr
            sig = (np.sin(2 * np.pi * 1046.5 * et) + 0.5 * np.sin(2 * np.pi * 1568.0 * et)) * np.exp(-et * 11.0)
            add_sfx(t0, sig, gain=0.42)
        elif kind == "sting":
            L = int(0.95 * sr)
            et = np.arange(L, dtype=np.float32) / sr
            sig = (
                np.sin(2 * np.pi * (110.0 * np.exp(-et * 1.8)) * et) * 0.7
                + np.sin(2 * np.pi * 233.08 * et) * 0.25
                + np.sin(2 * np.pi * 311.13 * et) * 0.20
            ) * np.exp(-et * 2.8)
            add_sfx(t0, sig, gain=0.62)
        else:
            L = int(0.14 * sr)
            et = np.arange(L, dtype=np.float32) / sr
            sig = np.sin(2 * np.pi * (420 + 500 * et / 0.14) * et) * np.exp(-et * 18.0)
            add_sfx(t0, sig, gain=0.35)

    bgm = np.clip(bgm, -0.95, 0.95)
    pcm = (bgm * 32767.0).astype(np.int16)
    stereo = np.column_stack([pcm, pcm]).ravel()
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(stereo.tobytes())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--episode", required=True, help="Path to 2D episode JSON")
    ap.add_argument("--audio", default="", help="Optional external voice audio (uses Faster-Whisper)")
    ap.add_argument("--whisper-model", default="small")
    ap.add_argument("--reuse-voice", action="store_true")
    ap.add_argument("--concurrency", type=int, default=2)
    ap.add_argument("--sync-panel", action="store_true")
    args = ap.parse_args()

    ep = json.loads(Path(args.episode).read_text(encoding="utf-8"))
    slug = ep["slug"]
    build_dir = Path(f"/tmp/akil_2d/{slug}")
    work_dir = build_dir / "work"
    out_dir = build_dir / "out"
    work_dir.mkdir(parents=True, exist_ok=True)
    out_dir.mkdir(parents=True, exist_ok=True)

    voice_mp3 = work_dir / "voice.mp3"
    ts_json = work_dir / "timestamps.json"

    # 1. Obtain voice & word timestamps (Faster-Whisper OR ElevenLabs eleven_v4)
    if args.audio:
        shutil.copy2(args.audio, voice_mp3)
        subprocess.run([
            sys.executable, str(REMOTION_DIR / "scripts" / "transcribe_whisper.py"),
            "--audio", str(voice_mp3), "--out", str(ts_json), "--model", args.whisper_model,
        ], check=True)
    else:
        sc_txt = work_dir / "script_v4.txt"
        sc_txt.write_text(ep["script_v4"], encoding="utf-8")
        tts_cmd = [
            sys.executable, str(KIT / "el_tts.py"),
            "--script", str(sc_txt), "--work", str(work_dir),
            "--stability", str(ep.get("stability", 0.5)),
        ]
        if args.reuse_voice and voice_mp3.exists() and ts_json.exists():
            tts_cmd.append("--reuse")
        subprocess.run(tts_cmd, check=True)

    ts = json.loads(ts_json.read_text(encoding="utf-8"))
    words = ts["words"]
    voice_dur = float(ts["duration"])
    total_dur = round(voice_dur + ep.get("tail_pad", 0.8), 2)

    # 2. Align scenes to spoken anchors
    scenes = copy.deepcopy(ep["scenes"])
    idx = 0
    for i, sc in enumerate(scenes):
        if i == 0:
            sc["t0"] = 0.0
        else:
            tf, idx = find_anchor_time(words, sc.get("anchor", ""), idx)
            sc["t0"] = round(tf, 3) if tf is not None else round(total_dur * sc.get("fallback_frac", i / len(scenes)), 3)
    for i, sc in enumerate(scenes):
        sc["t1"] = scenes[i + 1]["t0"] if i + 1 < len(scenes) else total_dur

    print(f"[2d] {slug}: {total_dur:.2f}s, {len(scenes)} scenes:")
    for sc in scenes:
        print(f"   {sc['id']}: {sc['t0']:5.2f}s -> {sc['t1']:5.2f}s ({sc['t1']-sc['t0']:4.1f}s) {sc['backdrop']} {sc.get('note','')}")

    # 3. Build BGM + SFX & mix with voice (-14 LUFS)
    sfx_events = []
    for sc in scenes:
        if sc.get("phonePopup"):
            sfx_events.append({"t": sc["t0"] + 0.08, "kind": "ping"})
        if sc.get("gauge"):
            sfx_events.append({"t": sc["t0"] + 0.15, "kind": "pop"})
        if sc.get("cliffhanger"):
            sfx_events.append({"t": sc["t0"] + 0.05, "kind": "sting"})

    bgm_wav = work_dir / "bgm.wav"
    synthesize_retro_bgm(
        total_dur, [sc["t0"] for sc in scenes[1:]], sfx_events, bgm_wav,
        mood=ep.get("mood", "mystery_comedy"), seed=ep.get("music_seed", 42),
    )

    pub_audio_dir = REMOTION_DIR / "public" / "audio"
    pub_audio_dir.mkdir(parents=True, exist_ok=True)
    mixed_mp3 = pub_audio_dir / f"{slug}.mp3"
    subprocess.run([
        "ffmpeg", "-y", "-v", "error",
        "-i", str(voice_mp3), "-i", str(bgm_wav),
        "-filter_complex",
        "[0:a]aformat=sample_rates=48000:channel_layouts=stereo[v];"
        "[1:a]aformat=sample_rates=48000:channel_layouts=stereo[b];"
        "[v][b]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0,"
        "loudnorm=I=-14:TP=-1.5:LRA=7[out]",
        "-map", "[out]", "-ar", "48000", "-ac", "2", "-b:a", "160k", str(mixed_mp3),
    ], check=True)

    # 3b. Stage any custom story-matched scene illustrations into public/bgs/<slug>/
    pub_bg_dir = REMOTION_DIR / "public" / "bgs" / slug
    for sc in scenes:
        bg_ref = sc.get("bgImage")
        if bg_ref:
            src_bg = Path(bg_ref)
            if not src_bg.is_absolute():
                cand1 = REPO / bg_ref
                cand2 = work_dir / bg_ref
                src_bg = cand1 if cand1.exists() else cand2
            if src_bg.exists():
                pub_bg_dir.mkdir(parents=True, exist_ok=True)
                dst_name = src_bg.name
                shutil.copy2(src_bg, pub_bg_dir / dst_name)
                sc["bgImage"] = f"bgs/{slug}/{dst_name}"
            else:
                print(f"[2d][WARN] bgImage not found: {bg_ref} -> falling back to SVG backdrop")
                sc.pop("bgImage", None)

    # 4. Write Remotion props & render 1080x1920 30fps MP4
    props = {
        "slug": slug,
        "seriesTag": ep.get("series_tag", ""),
        "durationSec": total_dur,
        "fps": 30,
        "audioSrc": f"audio/{slug}.mp3",
        "characters": ep["characters"],
        "scenes": scenes,
        "captions": build_captions(words),
        "words": words,
    }
    props_path = work_dir / "remotion_props.json"
    props_path.write_text(json.dumps(props, ensure_ascii=False, indent=2), encoding="utf-8")

    mp4_out = out_dir / ep["mp4_name"]
    env = os.environ.copy()
    env.setdefault("CHROME_BIN", shutil.which("google-chrome") or shutil.which("chromium") or "/usr/bin/google-chrome")
    subprocess.run([
        "npx", "remotion", "render", "src/index.ts", "RetroStory2D", str(mp4_out),
        f"--props={props_path}",
        f"--concurrency={args.concurrency}",
        "--codec=h264",
        "--pixel-format=yuv420p",
        "--crf=22",
        "--browser-executable", env["CHROME_BIN"],
        "--gl=swiftshader",
    ], cwd=str(REMOTION_DIR), env=env, check=True)

    # 5. QA checks + 6x4 contact sheet
    qa_sheet = out_dir / "qa_sheet.jpg"
    fps_sheet = round(24.0 / max(total_dur, 1.0), 4)
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", str(mp4_out),
        "-vf", f"fps={fps_sheet},scale=216:-1,tile=6x4", "-frames:v", "1", "-q:v", "3",
        str(qa_sheet),
    ], check=True)

    fz = subprocess.run([
        "ffmpeg", "-nostats", "-i", str(mp4_out),
        "-vf", "freezedetect=n=0.0005:d=0.6,blackdetect=d=0.1", "-an", "-f", "null", "-",
    ], capture_output=True, text=True).stderr
    freeze_n = len(re.findall(r"freeze_start|black_start", fz))
    eb = subprocess.run([
        "ffmpeg", "-nostats", "-i", str(mp4_out), "-af", "ebur128", "-f", "null", "-",
    ], capture_output=True, text=True).stderr
    lufs = [ln.strip() for ln in eb.splitlines() if "I:" in ln and "LUFS" in ln]
    size_mb = round(mp4_out.stat().st_size / (1024 * 1024), 1)
    print(f"[QA] freeze/black={freeze_n} | {lufs[-1] if lufs else 'N/A'} | {size_mb} MB | {total_dur:.2f}s")

    if args.sync_panel:
        dst = REPO / "files" / slug
        (dst / "out").mkdir(parents=True, exist_ok=True)
        (dst / "work").mkdir(parents=True, exist_ok=True)
        shutil.copy2(mp4_out, dst / "out" / ep["mp4_name"])
        shutil.copy2(qa_sheet, dst / "out" / "qa_sheet.jpg")
        shutil.copy2(voice_mp3, dst / "work" / "voice.mp3")
        shutil.copy2(ts_json, dst / "work" / "timestamps.json")

        vpath = REPO / "videos.json"
        vdata = json.loads(vpath.read_text(encoding="utf-8"))
        vlist = vdata if isinstance(vdata, list) else vdata["videos"]
        clean_script = re.sub(r"\[[^\]]+\]\s*", "", ep["script_v4"]).strip()
        entry = {
            "slug": slug,
            "title": ep["title"],
            "status": "Hazır",
            "script": clean_script,
            "meta": {
                "youtube": {"title": ep["youtube_title"], "description": ep["youtube_desc"]},
                "instagram": {"caption": ep.get("ig_caption", ep["youtube_desc"])},
                "cover_title": ep.get("cover_title", ""),
                "flow_prompt": ep.get("flow_prompt", ""),
            },
            "words": len(clean_script.split()),
            "frames": int(round(total_dur * 30)),
            "voice": f"files/{slug}/work/voice.mp3",
            "qa": f"files/{slug}/out/qa_sheet.jpg",
            "video": f"files/{slug}/out/{ep['mp4_name']}",
            "fileName": ep["mp4_name"],
            "sizeMB": size_mb,
            "updated": datetime.now(timezone.utc).isoformat(),
            "width": 1080,
            "height": 1920,
            "duration": round(total_dur, 2),
        }
        vlist = [x for x in vlist if x.get("slug") != slug]
        long_idx = next((i for i, x in enumerate(vlist) if x.get("slug", "").startswith("long")), len(vlist))
        vlist.insert(long_idx, entry)
        if isinstance(vdata, list):
            vdata = vlist
        else:
            vdata["videos"] = vlist
        vpath.write_text(json.dumps(vdata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"[panel] Synced {slug} -> files/{slug}/ & videos.json")


if __name__ == "__main__":
    main()
