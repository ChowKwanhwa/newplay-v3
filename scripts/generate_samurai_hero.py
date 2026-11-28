#!/usr/bin/env python3
"""
Generate the upgraded Cyber-Samurai Plai Hero 16:9 poster (2K) and seamless looping video
for NewPlay v2 using Visionary API (with Chuhe API fallback for video).
Supports --poster-only and --video-only so we can inspect the keyframe before animating.
"""
from __future__ import annotations

import argparse
import base64
import io
import json
import os
import sys
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = Path(__file__).resolve().parents[1] / "public" / "assets" / "generated"
OUT_DIR.mkdir(parents=True, exist_ok=True)
MANIFEST_PATH = OUT_DIR / "manifest.json"
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

POSTER_KEY = "hero-samurai-plai-poster"
POSTER_FILE = "hero-samurai-plai-poster.webp"
VIDEO_FILE = "hero-samurai-plai-loop.mp4"


def load_dotenv(path: Path) -> dict[str, str]:
    env: dict[str, str] = {}
    if not path.is_file():
        return env
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def api_json(url: str, headers: dict[str, str], body: dict | None = None, timeout: int = 60) -> dict:
    data = json.dumps(body).encode("utf-8") if body is not None else None
    merged = {"User-Agent": UA, "Accept": "application/json", **headers}
    req = urllib.request.Request(url, data=data, headers=merged, method="POST" if data is not None else "GET")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        detail = err.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {err.code} for {url}: {detail}") from err


def download_bytes(url: str, headers: dict[str, str] | None = None, timeout: int = 180) -> bytes:
    merged = {"User-Agent": UA, **(headers or {})}
    req = urllib.request.Request(url, headers=merged)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def make_ref_data_uri(img_path: Path, max_side: int = 768) -> str:
    from PIL import Image

    with Image.open(img_path) as im:
        im.thumbnail((max_side, max_side))
        buf = io.BytesIO()
        im.save(buf, format="PNG", optimize=True)
        b64 = base64.b64encode(buf.getvalue()).decode("ascii")
        return f"data:image/png;base64,{b64}"


def save_webp(raw: bytes, target: Path, max_width: int = 1920, quality: int = 88) -> None:
    from PIL import Image

    with Image.open(io.BytesIO(raw)) as im:
        if im.width > max_width:
            ratio = max_width / im.width
            im = im.resize((max_width, int(im.height * ratio)), Image.Resampling.LANCZOS)
        if im.mode not in ("RGB", "RGBA"):
            im = im.convert("RGB")
        im.save(target, format="WEBP", quality=quality, method=6)


def generate_poster(v_headers: dict[str, str], manifest: dict, force: bool = False) -> str:
    out_file = OUT_DIR / POSTER_FILE
    if not force and out_file.is_file() and manifest.get("images", {}).get(POSTER_KEY, {}).get("url"):
        print(f"[skip] {POSTER_KEY} already exists -> {out_file.name}")
        return manifest["images"][POSTER_KEY]["url"]

    plai_ref = make_ref_data_uri(ROOT / "design" / "assets" / "plai-intro-transparent.png")
    prompt = (
        "Epic AAA game trailer keyframe artwork, wide cinematic 16:9 composition. "
        "Transform the exact cute white baby elephant mascot Plai from the reference image (keeping Plai's recognizable white elephant face, big round ears, short trunk, expressive confident eyes, and signature head tuft) "
        "into an ultra-cool Neo-Cyber Samurai Ronin Warrior! "
        "Plai wears sleek futuristic midnight-navy (#070E2A) and electric-cobalt (#234BFF) layered streetwear samurai armor: a flowing tech-haori coat with glowing neon-mint (#0BE08B) and blazing gold (#FFE44D) energy trims, sculpted armored shoulder pauldrons, cyber samurai gauntlets, and a fluttering glowing headband ribbon. "
        "Plai is posed in a badass heroic combat-ready stance wielding a luminous curved plasma energy katana glowing electric cyan-mint and golden-white along the blade edge, held dynamically across/beside the body with crackling plasma arcs. "
        "Surrounding Samurai Plai in a wide breathtaking 3D elemental vortex are swirling multi-element effects flying dynamically through the air: crackling cobalt-blue lightning arcs, luminous neon-mint wind slashes and glowing energy sakura petals, fiery golden-amber flame ember ribbons, translucent cyan water crescents, and hovering holographic crystal shurikens. "
        "IMPORTANT COMPOSITION: Wide medium-full-body hero shot where Samurai Plai is centered cleanly and occupies ONLY about 52% to 58% of the frame height (NOT a giant close-up face), leaving generous deep obsidian-midnight navy (#060B24 to #0A1333) dark atmospheric space around the left, right, top, and bottom margins so edges dissolve seamlessly into a dark website hero background. "
        "Ultra-crisp 3D collectible pop-vinyl meets high-budget anime game cinematic lighting, dramatic cyan-gold rim lights, rich depth of field, zero text, zero letters, zero watermark, no UI elements."
    )

    payload = {
        "model": "nano-banana-pro",
        "prompt": prompt,
        "images": [plai_ref],
        "size": "16:9",
        "resolution": "2K",
        "client_request_id": f"npv2-samurai-poster-{uuid.uuid4().hex[:8]}",
    }
    print(f"[submit image] {POSTER_KEY} (nano-banana-pro 16:9 2K)...")
    resp = api_json(
        "https://api.visionary.beer/v1/images/generations",
        {**v_headers, "Idempotency-Key": f"npv2-samurai-img-{uuid.uuid4().hex[:10]}"},
        payload,
    )
    tid = resp["data"][0]["task_id"]
    print(f"  -> task_id={tid}")

    start = time.time()
    while time.time() - start < 300:
        time.sleep(5)
        batch = api_json("https://api.visionary.beer/v1/tasks/batch", v_headers, {"ids": [tid]})
        item = (batch.get("data") or [None])[0]
        if not item:
            continue
        status = item.get("status")
        if status == "completed":
            url = item["result"]["images"][0]["url"][0]
            raw = download_bytes(url)
            save_webp(raw, out_file, max_width=1920, quality=88)
            manifest.setdefault("images", {})[POSTER_KEY] = {"file": POSTER_FILE, "url": url, "task_id": tid}
            MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False))
            print(f"[done image] {POSTER_KEY} -> {out_file.name} ({out_file.stat().st_size // 1024} KB)")
            return url
        if status == "failed":
            raise RuntimeError(f"Poster generation failed: {item.get('error')}")
        print(f"  ...poster status={status} ({int(time.time() - start)}s)")

    raise TimeoutError("Timed out waiting for samurai poster generation")


def generate_video(v_key: str, v_headers: dict[str, str], c_key: str | None, manifest: dict, force: bool = False) -> None:
    video_file = OUT_DIR / VIDEO_FILE
    if not force and video_file.is_file() and video_file.stat().st_size > 100_000:
        print(f"[skip] video already exists -> {video_file.name} ({video_file.stat().st_size // 1024} KB)")
        return

    poster_url = manifest["images"][POSTER_KEY]["url"]
    video_prompt = (
        "Smooth, epic AAA anime-3D game hero background animation loop from this exact keyframe. "
        "Keep Cyber-Samurai Plai centered at the exact same medium-wide scale in a powerful poised warrior breathing stance: Plai's tech-haori sleeves, armored sash, and glowing headband ribbons billow dramatically in the energy wind, eyes blink with cool determination, and the glowing cyan-gold plasma katana hums and flickers with electric plasma arcs. "
        "All around Samurai Plai, the rich multi-element vortex orbits and swirls continuously in crisp 3D motion: crackling cobalt lightning bolts arc smoothly, luminous neon-mint wind slashes and glowing sakura petals drift and spin, golden flame ember ribbons flow, and floating crystal shurikens hover and rotate against the deep dark midnight-navy void. "
        "Camera stays rock-steady with only subtle cinematic breathing so foreground hero typography stays crisp and legible. Silky fluid motion, high visual polish, no harsh cuts, no camera zoom-in."
    )

    video_ok = False
    try:
        idem = f"npv2-samurai-vid-{uuid.uuid4().hex[:10]}"
        print("[submit video] Visionary minimax-h3 (6s 768p 16:9)...")
        v_resp = api_json(
            "https://api.visionary.beer/v1/videos",
            {**v_headers, "Idempotency-Key": idem},
            {
                "model": "minimax-h3",
                "prompt": video_prompt,
                "duration": 6,
                "resolution": "768p",
                "aspect_ratio": "16:9",
                "reference_images": [poster_url],
            },
        )
        vid_id = v_resp["id"]
        print(f"  -> video_task_id={vid_id}")
        v_start = time.time()
        while time.time() - v_start < 480:
            time.sleep(8)
            st = api_json(f"https://api.visionary.beer/v1/videos/{vid_id}", {"Authorization": f"Bearer {v_key}"})
            status = st.get("status")
            print(f"  ...video status={status} ({int(time.time() - v_start)}s)")
            if status == "completed":
                content_url = f"https://api.visionary.beer/v1/videos/{vid_id}/content?download=1"
                mp4_bytes = download_bytes(content_url, {"Authorization": f"Bearer {v_key}"}, timeout=180)
                video_file.write_bytes(mp4_bytes)
                manifest["samurai_video"] = {
                    "provider": "visionary",
                    "model": "minimax-h3",
                    "id": vid_id,
                    "file": VIDEO_FILE,
                }
                MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False))
                print(f"[done video] -> {video_file.name} ({video_file.stat().st_size // 1024} KB)")
                video_ok = True
                break
            if status == "failed":
                raise RuntimeError(f"Visionary video failed: {st.get('error')}")
    except Exception as exc:
        print(f"[warn] Visionary video failed: {exc}", file=sys.stderr)

    if not video_ok and c_key:
        print("[fallback video] Trying Chuhe API seedance-2.0-anci...")
        c_headers = {"Authorization": f"Bearer {c_key}", "Content-Type": "application/json"}
        c_resp = api_json(
            "https://api.lk888.ai/v1/media/generate",
            c_headers,
            {
                "model": "seedance-2.0-anci",
                "prompt": video_prompt,
                "params": {
                    "mode": "cankaosheng",
                    "version": "快速",
                    "duration": "5",
                    "aspect_ratio": "16:9",
                    "resolution": "720p",
                    "images": [poster_url],
                },
            },
        )
        tid = c_resp["task_id"]
        print(f"  -> chuhe task_id={tid}")
        c_start = time.time()
        while time.time() - c_start < 480:
            time.sleep(8)
            st = api_json(f"https://api.lk888.ai/v1/media/status?task_id={tid}", c_headers)
            print(f"  ...chuhe status={st.get('state')} progress={st.get('progress')} ({int(time.time() - c_start)}s)")
            if st.get("is_final"):
                if st.get("state") == "success" and st.get("result_url"):
                    mp4_bytes = download_bytes(st["result_url"], timeout=180)
                    video_file.write_bytes(mp4_bytes)
                    manifest["samurai_video"] = {
                        "provider": "chuhe",
                        "model": "seedance-2.0-anci",
                        "id": tid,
                        "file": VIDEO_FILE,
                    }
                    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False))
                    print(f"[done video via chuhe] -> {video_file.name} ({video_file.stat().st_size // 1024} KB)")
                    video_ok = True
                    break
                raise RuntimeError(f"Chuhe video failed: {st}")

    if not video_ok:
        raise RuntimeError("Samurai video generation failed on all providers")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--poster-only", action="store_true")
    parser.add_argument("--video-only", action="store_true")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()

    env = load_dotenv(ROOT / ".env")
    v_key = os.environ.get("VISIONARY_KEY") or env.get("VISIONARY_KEY")
    c_key = os.environ.get("CHUHE_KEY") or env.get("CHUHE_KEY")
    if not v_key:
        print("ERROR: VISIONARY_KEY not found in .env", file=sys.stderr)
        sys.exit(1)

    v_headers = {
        "Authorization": f"Bearer {v_key}",
        "Content-Type": "application/json",
    }
    manifest: dict = json.loads(MANIFEST_PATH.read_text()) if MANIFEST_PATH.is_file() else {"images": {}, "video": {}}

    if not args.video_only:
        generate_poster(v_headers, manifest, force=args.force)
    if not args.poster_only:
        generate_video(v_key, v_headers, c_key, manifest, force=args.force)


if __name__ == "__main__":
    main()
