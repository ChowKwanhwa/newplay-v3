#!/usr/bin/env python3
"""
Generate NewPlay v2 bespoke visual assets (Hero 16:9 Plai poster + loop video + 5 vertical 9:14 coverflow posters)
using Visionary API (with optional Chuhe API fallback). Reads VISIONARY_KEY / CHUHE_KEY from ../.env.
"""
from __future__ import annotations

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


UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"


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


def download_bytes(url: str, headers: dict[str, str] | None = None, timeout: int = 120) -> bytes:
    merged = {"User-Agent": UA, **(headers or {})}
    req = urllib.request.Request(url, headers=merged)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def make_ref_data_uri(img_path: Path, max_side: int = 768) -> str:
    try:
        from PIL import Image

        with Image.open(img_path) as im:
            im.thumbnail((max_side, max_side))
            buf = io.BytesIO()
            im.save(buf, format="PNG", optimize=True)
            b64 = base64.b64encode(buf.getvalue()).decode("ascii")
            return f"data:image/png;base64,{b64}"
    except Exception:
        b64 = base64.b64encode(img_path.read_bytes()).decode("ascii")
        return f"data:image/png;base64,{b64}"


def save_webp(raw: bytes, target: Path, max_width: int = 1440, quality: int = 86) -> None:
    try:
        from PIL import Image

        with Image.open(io.BytesIO(raw)) as im:
            if im.width > max_width:
                ratio = max_width / im.width
                im = im.resize((max_width, int(im.height * ratio)), Image.Resampling.LANCZOS)
            if im.mode not in ("RGB", "RGBA"):
                im = im.convert("RGB")
            im.save(target, format="WEBP", quality=quality, method=6)
    except Exception:
        target.write_bytes(raw)


def main() -> None:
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

    plai_ref_path = ROOT / "design" / "assets" / "plai-intro-transparent.png"
    plai_agent_ref_path = ROOT / "design" / "assets" / "plai-agent-transparent.png"
    plai_ref = make_ref_data_uri(plai_ref_path)
    plai_agent_ref = make_ref_data_uri(plai_agent_ref_path)

    manifest: dict = json.loads(MANIFEST_PATH.read_text()) if MANIFEST_PATH.is_file() else {"images": {}, "video": {}}

    image_specs = [
        {
            "key": "hero-plai-poster",
            "file": "hero-plai-poster.webp",
            "model": "nano-banana-pro",
            "size": "16:9",
            "resolution": "2K",
            "refs": [plai_ref],
            "max_width": 1920,
            "prompt": (
                "Cinematic hero keyframe illustration for a next-gen youth gaming platform. "
                "Keep the exact cute white baby elephant mascot Plai from the reference image (wearing white streetwear hoodie with teal-mint pocket trim and blue pants), "
                "framed in an iconic centered dramatic upper-body hero close-up, wearing sleek translucent cyber-blue futuristic visor glasses pushed slightly up and glowing mint-cyan DJ headphones. "
                "Behind Plai, high-energy stylized anime speed lines, electric cobalt blue (#234BFF) and neon mint (#0BE08B) volumetric energy arcs and subtle glowing bokeh particles radiate outward from center against a deep midnight navy (#0A1333) dark background. "
                "Edges fade cleanly into deep dark midnight navy #0A1333 so it blends seamlessly into a dark website hero section. "
                "Bold, ultra-clean 3D vinyl pop-toy meets sleek anime lighting, crisp rim lights, zero text, zero watermark, no UI elements."
            ),
        },
        {
            "key": "deck-lieflat",
            "file": "deck-lieflat.webp",
            "model": "nano-banana-pro",
            "size": "2:3",
            "resolution": "2K",
            "refs": [plai_ref],
            "max_width": 960,
            "prompt": (
                "Vertical 2:3 flagship game poster art, bold youthful 3D stylized game illustration. "
                "The cute white baby elephant mascot Plai from the reference image is cozily tucked into a high-tech glowing neon fortress bed inside a magical fantasy dorm room, commanding holographic glowing blue-gold defense turrets and floating energy shields against playful purple shadow phantoms outside the reinforced neon door. "
                "Rich electric blue (#234BFF), mint cyan (#0BE08B), warm gold (#FFE44D) highlights, dramatic isometric depth, ultra-crisp 3D cinema render, generous dark atmospheric gradient at top and bottom margins for UI badge readability. Zero text, zero logo, no watermark."
            ),
        },
        {
            "key": "deck-2048",
            "file": "deck-2048.webp",
            "model": "nano-banana-pro",
            "size": "2:3",
            "resolution": "2K",
            "refs": [plai_ref],
            "max_width": 960,
            "prompt": (
                "Vertical 2:3 modern arcade puzzle game poster art, glossy 3D pop-toy aesthetic. "
                "Floating translucent glass and sunshine-yellow (#FFE44D), mint-green (#0BE08B), electric-blue (#234BFF), and lavender (#C6B8FF) rounded tactile number cubes merging with sparkling energy trails on a glowing floating cyber game board, with the cute white baby elephant mascot Plai playfully tapping a glowing golden 2048 tile in the center. "
                "Deep indigo-blue atmospheric studio background, crisp studio specular highlights, playful Gen-Z neo-arcade energy. No extra text or watermarks (only clean cube numerals like 2048 on the hero tile)."
            ),
        },
        {
            "key": "deck-jump",
            "file": "deck-jump.webp",
            "model": "nano-banana-pro",
            "size": "2:3",
            "resolution": "2K",
            "refs": [plai_ref],
            "max_width": 960,
            "prompt": (
                "Vertical 2:3 dynamic arcade action game poster art, vibrant 3D stylized render. "
                "The cute white baby elephant mascot Plai from the reference image (wearing white streetwear hoodie with mint accents and chunky sneakers) caught mid-air in an exhilarating joyful leap between floating isometric neon-lit cyan, cobalt blue (#234BFF), and sunshine-yellow (#FFE44D) stepped platforms soaring above clouds and starry twilight sky. "
                "Glowing kinetic jump arc trail behind Plai, dynamic low-angle camera, ultra-clean glossy toy lighting, rich depth of field, zero text, zero watermark."
            ),
        },
        {
            "key": "deck-poker",
            "file": "deck-poker.webp",
            "model": "nano-banana-pro",
            "size": "2:3",
            "resolution": "2K",
            "refs": [plai_ref],
            "max_width": 960,
            "prompt": (
                "Vertical 2:3 stylish futuristic card arena game poster art, bold neo-pop 3D illustration. "
                "The cute white baby elephant mascot Plai from the reference image smiling confidently with cool cyber sunglasses at a sleek glowing midnight-blue holographic card arena table, surrounded by floating glossy Ace of Spades and King of Hearts playing cards, luminous cobalt-blue and neon-mint crystal tokens, and dynamic light streaks. "
                "Crisp high-contrast lighting, electric blue (#234BFF), crimson heart accent, mint glow (#0BE08B), dark dramatic vignette at top and bottom. Zero text, zero watermark."
            ),
        },
        {
            "key": "deck-studio",
            "file": "deck-studio.webp",
            "model": "nano-banana-pro",
            "size": "2:3",
            "resolution": "2K",
            "refs": [plai_agent_ref],
            "max_width": 960,
            "prompt": (
                "Vertical 2:3 trendy AI creative studio poster art, ultra-fashionable Gen-Z 3D pop-vinyl aesthetic. "
                "The cute white baby elephant mascot Plai from the reference image wearing futuristic glowing yellow-cyan headphones and stylish layered streetwear, DJing and conjuring floating neon soundwave ribbons, iridescent fashion fabric swatches, and holographic star badges in a vibrant electric-purple, cobalt-blue (#234BFF), and mint (#0BE08B) studio spotlight. "
                "Energetic, bold, sleek magazine-cover lighting, zero text, zero watermark."
            ),
        },
    ]

    # Submit missing image tasks
    pending: dict[str, str] = {}
    for spec in image_specs:
        out_file = OUT_DIR / spec["file"]
        if out_file.is_file() and manifest.get("images", {}).get(spec["key"], {}).get("url"):
            print(f"[skip] {spec['key']} already generated -> {out_file.name}")
            continue
        payload = {
            "model": spec["model"],
            "prompt": spec["prompt"],
            "images": spec["refs"],
            "size": spec["size"],
            "resolution": spec["resolution"],
            "client_request_id": f"npv2-{spec['key']}-{uuid.uuid4().hex[:8]}",
        }
        print(f"[submit image] {spec['key']} ({spec['model']} {spec['size']} {spec['resolution']})...")
        resp = api_json(
            "https://api.visionary.beer/v1/images/generations",
            {**v_headers, "Idempotency-Key": f"npv2-img-{spec['key']}-{uuid.uuid4().hex[:10]}"},
            payload,
        )
        task_id = resp["data"][0]["task_id"]
        pending[spec["key"]] = task_id
        print(f"  -> task_id={task_id}")
        time.sleep(0.5)

    # Poll all pending image tasks in batches
    spec_by_key = {s["key"]: s for s in image_specs}
    start = time.time()
    while pending and time.time() - start < 420:
        time.sleep(5)
        ids = list(pending.values())
        batch = api_json("https://api.visionary.beer/v1/tasks/batch", v_headers, {"ids": ids})
        by_id = {item["id"]: item for item in batch.get("data", [])}
        done_keys = []
        for key, tid in pending.items():
            item = by_id.get(tid)
            if not item:
                continue
            status = item.get("status")
            if status == "completed":
                url = item["result"]["images"][0]["url"][0]
                raw = download_bytes(url)
                spec = spec_by_key[key]
                out_file = OUT_DIR / spec["file"]
                save_webp(raw, out_file, max_width=spec["max_width"])
                manifest.setdefault("images", {})[key] = {"file": spec["file"], "url": url, "task_id": tid}
                MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False))
                print(f"[done image] {key} -> {out_file.name} ({out_file.stat().st_size // 1024} KB)")
                done_keys.append(key)
            elif status == "failed":
                raise RuntimeError(f"Image task {key} ({tid}) failed: {item.get('error')}")
        for k in done_keys:
            pending.pop(k, None)
        if pending:
            print(f"  ...waiting on {list(pending.keys())} ({int(time.time() - start)}s)")

    if pending:
        raise TimeoutError(f"Timed out waiting for image tasks: {pending}")

    # Generate Hero 16:9 looping video from hero-plai-poster URL
    video_file = OUT_DIR / "hero-plai-loop.mp4"
    if video_file.is_file() and video_file.stat().st_size > 100_000:
        print(f"[skip] video already exists -> {video_file.name} ({video_file.stat().st_size // 1024} KB)")
        return

    poster_url = manifest["images"]["hero-plai-poster"]["url"]
    video_prompt = (
        "Smooth, seamless high-energy anime-meets-3D hero background loop. "
        "Keep the exact white baby elephant mascot Plai centered in frame with gentle confident breathing, subtle head tilt, blinking expressive eyes, and slight glowing pulse on the futuristic visor and mint headphones. "
        "Behind Plai, electric cobalt-blue and neon-mint radial speed lines and soft volumetric light streaks continuously flow and pulse outward smoothly against the deep midnight navy dark background. "
        "Camera stays rock-steady with subtle atmospheric breathing so text centered over it remains super readable. High aesthetic polish, silky 60fps feel, no sudden cuts."
    )

    video_ok = False
    # Try Visionary minimax-h3 (6s 768p 16:9 = 216 credits) with reference_images
    try:
        idem = f"npv2-hero-vid-{uuid.uuid4().hex[:10]}"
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
                manifest["video"] = {"provider": "visionary", "model": "minimax-h3", "id": vid_id, "file": video_file.name}
                MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False))
                print(f"[done video] -> {video_file.name} ({video_file.stat().st_size // 1024} KB)")
                video_ok = True
                break
            if status == "failed":
                raise RuntimeError(f"Visionary video failed: {st.get('error')}")
    except Exception as exc:
        print(f"[warn] Visionary video failed: {exc}", file=sys.stderr)

    # Fallback to Chuhe API if Visionary video failed and CHUHE_KEY is present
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
                    manifest["video"] = {"provider": "chuhe", "model": "seedance-2.0-anci", "id": tid, "file": video_file.name}
                    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False))
                    print(f"[done video via chuhe] -> {video_file.name} ({video_file.stat().st_size // 1024} KB)")
                    video_ok = True
                    break
                raise RuntimeError(f"Chuhe video failed: {st}")

    if not video_ok:
        raise RuntimeError("Video generation failed on all providers")


if __name__ == "__main__":
    main()
