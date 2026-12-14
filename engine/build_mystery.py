#!/usr/bin/env python3
"""
AKILALMAZ Gizem & Sorgu Testi Engine (9:16 Noir Detective / Interactive Puzzle Shorts)
- 1080x1920, 30 FPS, smooth Ken Burns zoom/pan, noir REC HUD, A/B/C suspect cards,
  3-way split-screen 5-second interactive countdown with ticking clock SFX, dramatic reveal flash,
  ElevenLabs eleven_v4 narration, dark thriller procedural BGM + SFX, loudnorm -14 LUFS,
  Turkish ASS captions, and 6x4 QA contact sheet.
"""
import argparse, json, math, os, re, shutil, subprocess, sys, wave
from datetime import datetime, timezone
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

REPO = Path(__file__).resolve().parent.parent
KIT = REPO / "engine" / "kit"
W, H, FPS = 1080, 1920, 30
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"


def _font(size, bold=True):
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size)


def _norm(s):
    return re.sub(r"[^a-zçğıöşü0-9]+", " ", s.lower()).strip()


def find_anchor_time(words, phrase, start_idx=0):
    target = _norm(phrase).split()
    if not target:
        return None, start_idx
    wn = [_norm(w["word"]) for w in words]
    n = len(target)
    for i in range(start_idx, len(wn) - n + 1):
        if all(wn[i + k].startswith(target[k]) or target[k].startswith(wn[i + k]) for k in range(n)):
            return float(words[i]["start"]), i + 1
    # Single-word fallback on first word
    for i in range(start_idx, len(wn)):
        if wn[i].startswith(target[0]):
            return float(words[i]["start"]), i + 1
    return None, start_idx


def synthesize_noir_audio(duration, scene_cuts, countdown_range, reveal_t, out_wav, seed=37):
    sr = 48000
    n = int(sr * duration)
    t = np.arange(n, dtype=np.float32) / sr
    rng = np.random.default_rng(seed)

    # Dark suspenseful bass pulse (D minor: D2=73.42, Bb1=58.27, A1=55.0, C2=65.41)
    bpm = 96.0
    beat_len = 60.0 / bpm
    bar_idx = (t / (beat_len * 4)).astype(int)
    roots = np.array([73.42, 58.27, 65.41, 55.0], dtype=np.float32)
    f_root = roots[bar_idx % 4]
    phase = np.cumsum(2 * np.pi * f_root / sr)
    # Heartbeat sub-pulse on every beat
    beat_pos = (t % beat_len) / beat_len
    env_pulse = np.exp(-beat_pos * 5.5) * 0.65 + 0.35
    bgm = (np.sin(phase) * 0.55 + np.sin(phase * 2.0) * 0.18 + np.sin(phase * 1.5) * 0.10) * env_pulse

    # High eerie noir shimmer pad
    shimmer = np.sin(2 * np.pi * 293.66 * t) * 0.08 + np.sin(2 * np.pi * 349.23 * t) * 0.06
    shimmer *= (0.6 + 0.4 * np.sin(2 * np.pi * 0.25 * t))
    bgm = bgm + shimmer

    # Subtle filtered rain/room tone
    noise = rng.normal(0, 0.015, n).astype(np.float32)
    bgm = bgm + noise

    # Scale BGM to ~ -14 dB relative to voice
    bgm_gain = 10 ** (-14.5 / 20.0)
    mix = bgm * bgm_gain

    def add_sfx(t0, sig, gain=0.45):
        i0 = int(t0 * sr)
        i1 = min(n, i0 + len(sig))
        if i0 < n and i1 > i0:
            mix[i0:i1] += sig[: i1 - i0] * gain

    # Scene cut whooshes
    w_len = int(0.22 * sr)
    wt = np.arange(w_len, dtype=np.float32) / sr
    whoosh = rng.normal(0, 1, w_len).astype(np.float32) * np.sin(np.pi * wt / 0.22) * np.exp(-wt * 6.0)
    for ct in scene_cuts:
        add_sfx(ct, whoosh, gain=0.22)

    # Countdown 5 crisp clock ticks!
    if countdown_range:
        c0, c1 = countdown_range
        step = (c1 - c0) / 5.0
        tk_len = int(0.06 * sr)
        tkt = np.arange(tk_len, dtype=np.float32) / sr
        for k in range(5):
            freq = 1200.0 if k % 2 == 0 else 950.0
            tick = np.sin(2 * np.pi * freq * tkt) * np.exp(-tkt * 55.0)
            add_sfx(c0 + k * step, tick, gain=0.55)

    # Dramatic reveal boom + chime
    if reveal_t is not None:
        r_len = int(0.75 * sr)
        rt = np.arange(r_len, dtype=np.float32) / sr
        boom = np.sin(2 * np.pi * (95.0 * np.exp(-rt * 2.5)) * rt) * np.exp(-rt * 4.0)
        chime = (np.sin(2 * np.pi * 880.0 * rt) + 0.5 * np.sin(2 * np.pi * 1318.5 * rt)) * np.exp(-rt * 4.5)
        add_sfx(reveal_t, boom * 0.7 + chime * 0.35, gain=0.65)

    # Write stereo 16-bit WAV
    mix = np.clip(mix, -0.95, 0.95)
    pcm = (mix * 32767.0).astype(np.int16)
    stereo = np.column_stack([pcm, pcm]).ravel()
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(stereo.tobytes())


def prep_img(path):
    im = Image.open(path).convert("RGB")
    # Oversize 1.14x for smooth Ken Burns without upscaling artifacts
    tw, th = int(W * 1.14), int(H * 1.14)
    return im.resize((tw, th), Image.LANCZOS)


def ken_burns_crop(big_im, prog, mode="zoom_in"):
    bw, bh = big_im.size
    if mode == "zoom_in":
        scale = 1.0 + 0.10 * prog
        dx, dy = 0.0, 0.0
    elif mode == "zoom_out":
        scale = 1.10 - 0.10 * prog
        dx, dy = 0.0, 0.0
    elif mode == "pan_right":
        scale = 1.08
        dx = -0.03 + 0.06 * prog
        dy = 0.0
    else:
        scale = 1.04 + 0.06 * prog
        dx = 0.02 - 0.04 * prog
        dy = 0.0

    cw = int(bw / scale)
    ch = int(cw * H / W)
    if ch > bh:
        ch = bh
        cw = int(ch * W / H)
    cx = int(bw / 2 + dx * bw)
    cy = int(bh / 2 + dy * bh)
    x0 = max(0, min(bw - cw, cx - cw // 2))
    y0 = max(0, min(bh - ch, cy - ch // 2))
    return big_im.crop((x0, y0, x0 + cw, y0 + ch)).resize((W, H), Image.BILINEAR)


def make_vignette():
    y, x = np.ogrid[:H, :W]
    nx = (x - W / 2.0) / (W / 2.0)
    ny = (y - H / 2.0) / (H / 2.0)
    dist = np.sqrt(nx * nx * 0.85 + ny * ny * 0.95)
    alpha = np.clip((dist - 0.62) / 0.55, 0.0, 1.0) ** 1.6 * 165.0
    # Top & bottom dark gradient scrim for crisp HUD & ASS legibility
    top_scrim = np.clip(1.0 - y / (H * 0.24), 0.0, 1.0) * 145.0
    bot_scrim = np.clip((y - H * 0.74) / (H * 0.26), 0.0, 1.0) * 175.0
    a = np.clip(np.maximum(alpha, np.maximum(top_scrim, bot_scrim)), 0, 210).astype(np.uint8)
    rgba = np.zeros((H, W, 4), dtype=np.uint8)
    rgba[:, :, 0] = 8
    rgba[:, :, 1] = 10
    rgba[:, :, 2] = 18
    rgba[:, :, 3] = a
    return Image.fromarray(rgba, "RGBA")


def draw_hud_overlay(frame_rgba, sc, local_t, dur, global_t, split_imgs=None):
    d = ImageDraw.Draw(frame_rgba)

    # Top-right subtle pulsing REC indicator
    if int(global_t * 2.2) % 2 == 0:
        d.ellipse([W - 185, 72, W - 161, 96], fill=(230, 57, 70, 235))
    d.text((W - 150, 68), "SORGU", font=_font(26), fill=(255, 255, 255, 210))

    kind = sc.get("kind", "scene")

    if kind == "hook":
        # Top crimson pill + bold two-line hook
        pill_text = sc.get("pill", "DOSYA #01 · GİZEMLİ SORGU")
        pf = _font(32)
        pw = int(pf.getlength(pill_text)) + 56
        px0 = (W - pw) // 2
        d.rounded_rectangle([px0, 150, px0 + pw, 212], radius=31, fill=(214, 40, 40, 235), outline=(255, 210, 63, 255), width=3)
        d.text((px0 + 28, 162), pill_text, font=pf, fill=(255, 255, 255, 255))

        hl = sc.get("headline", "YALANCIYI BUL!")
        hf = _font(74)
        hw = hf.getlength(hl)
        d.text(((W - hw) / 2, 234), hl, font=hf, fill=(255, 210, 63, 255), stroke_width=8, stroke_fill=(18, 14, 24, 255))

    elif kind == "suspect":
        letter = sc["letter"]
        name = sc["name"]
        quote = sc.get("quote", "")
        # Top suspect badge bar
        d.rounded_rectangle([68, 145, W - 68, 255], radius=22, fill=(14, 18, 30, 220), outline=(255, 210, 63, 230), width=4)
        d.rounded_rectangle([84, 160, 174, 240], radius=16, fill=(255, 210, 63, 255))
        lf = _font(56)
        lw = lf.getlength(letter)
        d.text((84 + (90 - lw) / 2, 167), letter, font=lf, fill=(18, 14, 24, 255))
        d.text((200, 174), f"ŞÜPHELİ {letter} · {name}", font=_font(44), fill=(255, 255, 255, 255))
        if quote:
            qf = _font(30)
            qw = qf.getlength(quote)
            d.rounded_rectangle([84, 274, W - 84, 342], radius=16, fill=(12, 16, 26, 200))
            d.text(((W - qw) / 2, 290), quote, font=qf, fill=(255, 235, 160, 255))

    elif kind == "countdown" and split_imgs:
        # Dark slate backdrop + 3 side-by-side suspect portrait cards!
        d.rectangle([0, 0, W, H], fill=(10, 12, 20, 255))
        title = sc.get("headline", "YALANCI HANGİSİ?")
        tf = _font(66)
        tw = tf.getlength(title)
        d.text(((W - tw) / 2, 150), title, font=tf, fill=(255, 210, 63, 255), stroke_width=7, stroke_fill=(18, 14, 24, 255))

        sub = "YORUMLARA A · B · C YAZ!"
        sf = _font(36)
        sw = sf.getlength(sub)
        d.text(((W - sw) / 2, 242), sub, font=sf, fill=(255, 255, 255, 235))

        cw, ch = 316, 680
        gap = 24
        x_start = (W - (cw * 3 + gap * 2)) // 2
        y_top = 340
        labels = [("A", "BAHÇIVAN"), ("B", "MİSAFİR"), ("C", "AŞÇI")]
        zoom = 1.0 + 0.08 * (local_t / max(dur, 0.1))
        for i, (ltr, nm) in enumerate(labels):
            cx = x_start + i * (cw + gap)
            src = split_imgs[i]
            sw0, sh0 = src.size
            crop_w = int(sw0 / zoom)
            crop_h = int(sh0 / zoom)
            ox = (sw0 - crop_w) // 2
            oy = (sh0 - crop_h) // 2
            card = src.crop((ox, oy, ox + crop_w, oy + crop_h)).resize((cw, ch), Image.BILINEAR)
            frame_rgba.paste(card, (cx, y_top))
            d = ImageDraw.Draw(frame_rgba)
            pulse = 180 + int(75 * math.sin(local_t * 5.0 + i * 2.1))
            d.rounded_rectangle([cx, y_top, cx + cw, y_top + ch], radius=18, outline=(255, 210, 63, pulse), width=5)
            d.rounded_rectangle([cx + 14, y_top + ch - 110, cx + cw - 14, y_top + ch - 14], radius=14, fill=(14, 18, 30, 230))
            d.text((cx + 30, y_top + ch - 96), ltr, font=_font(58), fill=(255, 210, 63, 255))
            d.text((cx + 102, y_top + ch - 82), nm, font=_font(30), fill=(255, 255, 255, 255))

        # Giant 5 -> 1 Countdown Circle & Progress Bar with smooth heartbeat pulse
        rem = max(1, 5 - int((local_t / max(dur, 0.1)) * 5))
        cy = 1190
        r = 108 + int(7 * abs(math.sin(local_t * math.pi * 2.0)))
        d.ellipse([W // 2 - r, cy - r, W // 2 + r, cy + r], fill=(214, 40, 40, 235), outline=(255, 210, 63, 255), width=8)
        nf = _font(118)
        nw = nf.getlength(str(rem))
        d.text((W // 2 - nw / 2, cy - 66), str(rem), font=nf, fill=(255, 255, 255, 255))

        # Progress bar
        bar_w = 780
        bx0 = (W - bar_w) // 2
        by0 = 1340
        frac = max(0.0, min(1.0, 1.0 - local_t / max(dur, 0.1)))
        d.rounded_rectangle([bx0, by0, bx0 + bar_w, by0 + 28], radius=14, fill=(40, 46, 62, 220))
        d.rounded_rectangle([bx0, by0, bx0 + int(bar_w * frac), by0 + 28], radius=14, fill=(255, 210, 63, 255))

    elif kind == "reveal":
        # Flash on first 0.25s
        if local_t < 0.25:
            fa = int(200 * (1.0 - local_t / 0.25))
            d.rectangle([0, 0, W, H], fill=(255, 255, 255, fa))

        # Green/Gold answer banner
        ans = sc.get("headline", "CEVAP: C — AŞÇI!")
        af = _font(64)
        aw = af.getlength(ans)
        d.rounded_rectangle([64, 148, W - 64, 260], radius=24, fill=(20, 110, 65, 235), outline=(255, 210, 63, 255), width=5)
        d.text(((W - aw) / 2, 168), ans, font=af, fill=(255, 210, 63, 255), stroke_width=5, stroke_fill=(15, 12, 20, 255))

        sub = sc.get("sub", "ELEKTRİK YOKKEN MİKRODALGA ÇALIŞMAZ!")
        sf = _font(32)
        sw = sf.getlength(sub)
        d.rounded_rectangle([64, 278, W - 64, 344], radius=16, fill=(14, 18, 30, 225))
        d.text(((W - sw) / 2, 294), sub, font=sf, fill=(255, 255, 255, 255))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--episode", required=True)
    ap.add_argument("--reuse-voice", action="store_true")
    ap.add_argument("--sync-panel", action="store_true")
    args = ap.parse_args()

    ep = json.loads(Path(args.episode).read_text(encoding="utf-8"))
    slug = ep["slug"]
    build_dir = Path(f"/tmp/akil_mystery/{slug}")
    work_dir = build_dir / "work"
    out_dir = build_dir / "out"
    work_dir.mkdir(parents=True, exist_ok=True)
    out_dir.mkdir(parents=True, exist_ok=True)

    # 1. TTS via existing el_tts.py (erkanv2 / eleven_v4)
    sc_txt = work_dir / "script_v4.txt"
    sc_txt.write_text(ep["script_v4"], encoding="utf-8")
    tts_cmd = [
        sys.executable, str(KIT / "el_tts.py"),
        "--script", str(sc_txt),
        "--work", str(work_dir),
        "--stability", str(ep.get("stability", 0.5)),
    ]
    if args.reuse_voice and (work_dir / "voice.mp3").exists():
        tts_cmd.append("--reuse")
    subprocess.run(tts_cmd, check=True)

    ts = json.loads((work_dir / "timestamps.json").read_text(encoding="utf-8"))
    words = ts["words"]
    voice_dur = float(ts["duration"])
    total_dur = voice_dur + 0.35
    total_frames = int(round(total_dur * FPS))

    # 2. Align scenes to spoken word anchors
    scenes = ep["scenes"]
    idx = 0
    for i, sc in enumerate(scenes):
        if i == 0:
            sc["t0"] = 0.0
        else:
            t_found, idx = find_anchor_time(words, sc.get("anchor", ""), idx)
            sc["t0"] = t_found if t_found is not None else round(total_dur * sc["fallback_frac"], 2)
    for i, sc in enumerate(scenes):
        sc["t1"] = scenes[i + 1]["t0"] if i + 1 < len(scenes) else total_dur

    print(f"[mystery] {slug}: {total_dur:.2f}s ({total_frames} frames), {len(scenes)} scenes:")
    for sc in scenes:
        print(f"   {sc['id']}: {sc['t0']:5.2f}s -> {sc['t1']:5.2f}s ({sc['t1']-sc['t0']:4.1f}s) {sc['kind']} {sc.get('name','')}")

    # 3. Synthesize noir thriller BGM + countdown ticks + reveal boom, mix with voice
    cuts = [sc["t0"] for sc in scenes[1:]]
    cd_sc = next((sc for sc in scenes if sc["kind"] == "countdown"), None)
    rev_sc = next((sc for sc in scenes if sc["kind"] == "reveal"), None)
    bgm_wav = work_dir / "noir_bgm.wav"
    synthesize_noir_audio(
        total_dur, cuts,
        (cd_sc["t0"], cd_sc["t1"]) if cd_sc else None,
        rev_sc["t0"] if rev_sc else None,
        bgm_wav, seed=ep.get("music_seed", 37),
    )

    mix_wav = work_dir / "mix_norm.wav"
    subprocess.run([
        "ffmpeg", "-y", "-v", "error",
        "-i", str(work_dir / "voice.mp3"),
        "-i", str(bgm_wav),
        "-filter_complex",
        "[0:a]aformat=sample_rates=48000:channel_layouts=stereo[v];"
        "[1:a]aformat=sample_rates=48000:channel_layouts=stereo[b];"
        "[v][b]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0,"
        "loudnorm=I=-14:TP=-1.5:LRA=7[out]",
        "-map", "[out]", "-ar", "48000", "-ac", "2", str(mix_wav)
    ], check=True)

    # 4. Preload scene images & vignette
    img_cache = {}
    for sc in scenes:
        p = sc.get("image")
        if p and p not in img_cache:
            img_cache[p] = prep_img(REPO / p)
    split_imgs = [Image.open(REPO / p).convert("RGB") for p in ep.get("split_images", [])]
    vig = make_vignette()

    # 5. Stream raw RGB frames directly into FFmpeg (zero disk PNG overhead, blazing fast!)
    mp4_out = out_dir / ep["mp4_name"]
    ass_path = work_dir / "captions.ass"
    ff_cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-f", "rawvideo", "-vcodec", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-i", str(mix_wav),
        "-vf", f"ass={ass_path}",
        "-c:v", "libx264", "-preset", "medium", "-crf", "22",
        "-maxrate", "2600k", "-bufsize", "5200k", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "128k", "-shortest", "-movflags", "+faststart",
        str(mp4_out),
    ]
    proc = subprocess.Popen(ff_cmd, stdin=subprocess.PIPE)

    for fi in range(total_frames):
        gt = fi / FPS
        sc = scenes[-1]
        for cand in scenes:
            if cand["t0"] <= gt < cand["t1"]:
                sc = cand
                break
        dur = max(0.05, sc["t1"] - sc["t0"])
        lt = gt - sc["t0"]
        prog = max(0.0, min(1.0, lt / dur))

        if sc["kind"] == "countdown":
            base = Image.new("RGBA", (W, H), (10, 12, 20, 255))
        else:
            rgb = ken_burns_crop(img_cache[sc["image"]], prog, sc.get("motion", "zoom_in"))
            base = Image.alpha_composite(rgb.convert("RGBA"), vig)

        draw_hud_overlay(base, sc, lt, dur, gt, split_imgs=split_imgs)
        proc.stdin.write(base.convert("RGB").tobytes())

    proc.stdin.close()
    if proc.wait() != 0:
        sys.exit("FFmpeg encode failed")

    # 6. QA checks + 6x4 contact sheet
    qa_sheet = out_dir / "qa_sheet.jpg"
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", str(mp4_out),
        "-vf", "fps=0.42,scale=216:-1,tile=6x4", "-frames:v", "1", "-q:v", "3",
        str(qa_sheet),
    ], check=True)

    fz = subprocess.run([
        "ffmpeg", "-nostats", "-i", str(mp4_out),
        "-vf", "freezedetect=n=0.0005:d=0.6,blackdetect=d=0.1", "-an", "-f", "null", "-"
    ], capture_output=True, text=True).stderr
    freeze_n = len(re.findall(r"freeze_start|black_start", fz))

    eb = subprocess.run([
        "ffmpeg", "-nostats", "-i", str(mp4_out), "-af", "ebur128", "-f", "null", "-"
    ], capture_output=True, text=True).stderr
    lufs = [ln.strip() for ln in eb.splitlines() if "I:" in ln and "LUFS" in ln]
    lufs_str = lufs[-1] if lufs else "N/A"
    size_mb = round(mp4_out.stat().st_size / (1024 * 1024), 1)
    print(f"[QA] freeze/black={freeze_n} | {lufs_str} | {size_mb} MB | {total_dur:.2f}s")

    if args.sync_panel:
        dst = REPO / "files" / slug
        (dst / "out").mkdir(parents=True, exist_ok=True)
        (dst / "work").mkdir(parents=True, exist_ok=True)
        shutil.copy2(mp4_out, dst / "out" / ep["mp4_name"])
        shutil.copy2(qa_sheet, dst / "out" / "qa_sheet.jpg")
        shutil.copy2(work_dir / "voice.mp3", dst / "work" / "voice.mp3")
        shutil.copy2(work_dir / "timestamps.json", dst / "work" / "timestamps.json")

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
            "frames": total_frames,
            "voice": f"files/{slug}/work/voice.mp3",
            "qa": f"files/{slug}/out/qa_sheet.jpg",
            "video": f"files/{slug}/out/{ep['mp4_name']}",
            "fileName": ep["mp4_name"],
            "sizeMB": size_mb,
            "updated": datetime.now(timezone.utc).isoformat(),
            "width": W,
            "height": H,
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
