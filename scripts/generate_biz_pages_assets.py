#!/usr/bin/env python3
"""
Generate bespoke 16:9 2K Hero visuals and 2 flagship looping videos for NewPlay v2's
4 Ecosystem Subpages (/studio/, /newcoin/, /cooperation/, /about/) using Visionary API
(nano-banana-pro + minimax-h3) with Chuhe API fallback for video.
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
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = Path(__file__).resolve().parents[1] / "public" / "assets" / "generated" / "pages"
OUT_DIR.mkdir(parents=True, exist_ok=True)
MANIFEST_PATH = OUT_DIR / "manifest.json"
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"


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


IMAGE_SPECS = [
    {
        "key": "studio-ai-hero",
        "file": "studio-ai-hero.webp",
        "prompt": (
            "Ultra-stylish young-fashion AAA 16:9 3D creative studio keyframe featuring the exact cute white baby elephant mascot Plai from the reference image. "
            "Plai wears oversized glowing electric-cobalt (#234BFF) studio headphones and a translucent holographic streetwear windbreaker, excitedly mixing music on a luminous floating neon synth deck while glowing musical waveform ribbons, floating vinyl discs, sparkling fashion color-swatch prisms, and holographic streetwear accessories orbit around Plai in a sleek midnight-navy (#070E2B) cyber studio! "
            "Vibrant rim lighting in neon mint (#0BE08B), dopamine yellow (#FFE44D), and cyber lavender (#C6B8FF). "
            "Wide 16:9 composition with Plai framed on the right 55% and clean deep atmospheric midnight-blue space on the left for bold typography. "
            "Pop-Mart luxury 3D vinyl toy render, ultra-sharp glass reflections, ZERO text, ZERO letters, ZERO watermarks."
        ),
    },
    {
        "key": "newcoin-hero-wide",
        "file": "newcoin-hero-wide.webp",
        "prompt": (
            "Electrifying luxury-futuristic 16:9 3D digital-ecosystem keyframe featuring the exact cute white baby elephant mascot Plai from the reference image. "
            "Plai floats dynamically beside a breathtaking giant translucent crystal-and-gold orbital emblem glowing with neon-mint (#0BE08B) and dopamine-yellow (#FFE44D) plasma rings! "
            "Orbiting gracefully along luminous cobalt (#234BFF) energy tracks are miniature glossy pop-art icons of a game controller, glowing music notes, sparkling diamond stars, and floating holographic cards inside a deep midnight-navy (#060D29) cosmos. "
            "Wide 16:9 layout placing Plai and the radiant golden-mint orbital core on the right 58%, leaving sleek dark midnight space on the left for crisp headline typography. "
            "Unreal Engine 5 glossy glass caustics + collectible 3D vinyl aesthetic, ZERO text, ZERO letters, ZERO numbers, ZERO watermarks."
        ),
    },
    {
        "key": "coop-hero-wide",
        "file": "coop-hero-wide.webp",
        "prompt": (
            "Bold young-fashion 16:9 3D futuristic collaboration keyframe featuring the exact cute white baby elephant mascot Plai from the reference image. "
            "Plai wears a sleek electric-cobalt (#234BFF) tech-streetwear bomber jacket and extends a friendly welcoming hand toward four floating luminous holographic portal cubes symbolizing Games, Creators, Tech, and Global Connectivity, linked together by glowing neon-mint (#0BE08B) and golden-yellow (#FFE44D) light bridges across a deep midnight-navy (#070F2E) skyline. "
            "Wide 16:9 composition with Plai and the glowing interconnected holographic nodes positioned on the right 55% and clean deep atmospheric navy space on the left. "
            "Ultra-crisp 3D vinyl toy meets neo-cyber architectural lighting, ZERO text, ZERO letters, ZERO logos, ZERO watermarks."
        ),
    },
    {
        "key": "about-hero-wide",
        "file": "about-hero-wide.webp",
        "prompt": (
            "Iconic breathtaking AAA brand-manifesto 16:9 3D keyframe featuring the exact cute white baby elephant mascot Plai from the reference image. "
            "Plai stands heroically with arms open wide atop a glowing floating midnight-cobalt cyber-island overlooking a radiant futuristic digital playground sky filled with aurora ribbons in neon mint (#0BE08B), electric cobalt (#234BFF), cyber violet (#8B5CF6), and golden sunbeams (#FFE44D), surrounded by floating game dice, vinyl records, and glowing starlight trails. "
            "Wide 16:9 composition with Plai heroically positioned on the right 55% and deep clean midnight-blue sky space on the left for bold manifesto typography. "
            "Pixar-meets-Pop-Mart luxury 3D render, volumetric god-rays, ZERO text, ZERO letters, ZERO watermarks."
        ),
    },
]

VIDEO_SPECS = [
    {
        "key": "studio-ai-loop",
        "image_key": "studio-ai-hero",
        "file": "studio-ai-loop.mp4",
        "prompt": (
            "Silky seamless 3D creative studio animation loop from this exact keyframe. "
            "Plai bobs happily to the rhythm wearing glowing cobalt headphones while tapping the luminous neon synth deck; "
            "glowing neon-mint and dopamine-yellow soundwave ribbons pulse smoothly, floating vinyl discs spin gently, and translucent fashion color prisms orbit smoothly through the midnight-navy studio. "
            "Camera stays rock-steady with subtle atmospheric shimmer. No cuts, no zoom, no text."
        ),
    },
    {
        "key": "newcoin-hero-loop",
        "image_key": "newcoin-hero-wide",
        "file": "newcoin-hero-loop.mp4",
        "prompt": (
            "Silky seamless 3D orbital animation loop from this exact keyframe. "
            "The giant radiant golden-mint crystal emblem rotates smoothly in 3D space while concentric cobalt and neon-mint plasma rings glide effortlessly around it; "
            "Plai hovers gently beside the glowing core as miniature game controllers, music notes, and starlight sparkles drift along orbital light trails in deep midnight cosmos. "
            "Rock-steady camera, silky smooth loop, no hard cuts, no text."
        ),
    },
]


def generate_single_image(spec: dict, v_headers: dict[str, str], plai_ref: str, manifest: dict) -> tuple[str, str]:
    key = spec["key"]
    out_file = OUT_DIR / spec["file"]
    existing_url = manifest.get("images", {}).get(key, {}).get("url")
    if out_file.is_file() and out_file.stat().st_size > 20_000 and existing_url:
        print(f"[skip image] {key} already exists")
        return key, existing_url

    payload = {
        "model": "nano-banana-pro",
        "prompt": spec["prompt"],
        "images": [plai_ref],
        "size": "16:9",
        "resolution": "2K",
        "client_request_id": f"npv2-{key}-{uuid.uuid4().hex[:8]}",
    }
    print(f"[submit image] {key} (nano-banana-pro 16:9 2K)...")
    resp = api_json(
        "https://api.visionary.beer/v1/images/generations",
        {**v_headers, "Idempotency-Key": f"npv2-img-{key}-{uuid.uuid4().hex[:8]}"},
        payload,
    )
    tid = resp["data"][0]["task_id"]
    print(f"  -> {key} task_id={tid}")

    start = time.time()
    while time.time() - start < 320:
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
            print(f"[done image] {key} -> {out_file.name} ({out_file.stat().st_size // 1024} KB)")
            return key, url
        if status == "failed":
            raise RuntimeError(f"Image {key} failed: {item.get('error')}")
    raise TimeoutError(f"Timed out waiting for image {key}")


def generate_single_video(spec: dict, image_url: str, v_key: str, v_headers: dict[str, str], c_key: str | None) -> tuple[str, dict]:
    key = spec["key"]
    video_file = OUT_DIR / spec["file"]
    if video_file.is_file() and video_file.stat().st_size > 100_000:
        print(f"[skip video] {key} already exists")
        return key, {"file": spec["file"], "cached": True}

    try:
        idem = f"npv2-vid-{key}-{uuid.uuid4().hex[:8]}"
        print(f"[submit video] {key} via Visionary minimax-h3 (6s 768p 16:9)...")
        v_resp = api_json(
            "https://api.visionary.beer/v1/videos",
            {**v_headers, "Idempotency-Key": idem},
            {
                "model": "minimax-h3",
                "prompt": spec["prompt"],
                "duration": 6,
                "resolution": "768p",
                "aspect_ratio": "16:9",
                "reference_images": [image_url],
            },
        )
        vid_id = v_resp["id"]
        print(f"  -> {key} video_task_id={vid_id}")
        v_start = time.time()
        while time.time() - v_start < 480:
            time.sleep(8)
            st = api_json(f"https://api.visionary.beer/v1/videos/{vid_id}", {"Authorization": f"Bearer {v_key}"})
            status = st.get("status")
            if status == "completed":
                content_url = f"https://api.visionary.beer/v1/videos/{vid_id}/content?download=1"
                mp4_bytes = download_bytes(content_url, {"Authorization": f"Bearer {v_key}"}, timeout=180)
                video_file.write_bytes(mp4_bytes)
                print(f"[done video] {key} -> {video_file.name} ({video_file.stat().st_size // 1024} KB)")
                return key, {"provider": "visionary", "model": "minimax-h3", "id": vid_id, "file": spec["file"]}
            if status == "failed":
                raise RuntimeError(f"Visionary video {key} failed: {st.get('error')}")
    except Exception as exc:
        print(f"[warn] Visionary video {key} failed: {exc}", file=sys.stderr)

    if c_key:
        print(f"[fallback video] {key} via Chuhe API seedance-2.0-anci...")
        c_headers = {"Authorization": f"Bearer {c_key}", "Content-Type": "application/json"}
        c_resp = api_json(
            "https://api.lk888.ai/v1/media/generate",
            c_headers,
            {
                "model": "seedance-2.0-anci",
                "prompt": spec["prompt"],
                "params": {
                    "mode": "cankaosheng",
                    "version": "快速",
                    "duration": "5",
                    "aspect_ratio": "16:9",
                    "resolution": "720p",
                    "images": [image_url],
                },
            },
        )
        tid = c_resp["task_id"]
        c_start = time.time()
        while time.time() - c_start < 480:
            time.sleep(8)
            st = api_json(f"https://api.lk888.ai/v1/media/status?task_id={tid}", c_headers)
            if st.get("is_final"):
                if st.get("state") == "success" and st.get("result_url"):
                    mp4_bytes = download_bytes(st["result_url"], timeout=180)
                    video_file.write_bytes(mp4_bytes)
                    print(f"[done video via chuhe] {key} -> {video_file.name} ({video_file.stat().st_size // 1024} KB)")
                    return key, {"provider": "chuhe", "model": "seedance-2.0-anci", "id": tid, "file": spec["file"]}
                raise RuntimeError(f"Chuhe video {key} failed: {st}")

    raise RuntimeError(f"Video {key} failed on all providers")


def main() -> None:
    env = load_dotenv(ROOT / ".env")
    v_key = os.environ.get("VISIONARY_KEY") or env.get("VISIONARY_KEY")
    c_key = os.environ.get("CHUHE_KEY") or env.get("CHUHE_KEY")
    if not v_key:
        print("ERROR: VISIONARY_KEY missing in .env", file=sys.stderr)
        sys.exit(1)

    v_headers = {"Authorization": f"Bearer {v_key}", "Content-Type": "application/json"}
    manifest: dict = json.loads(MANIFEST_PATH.read_text()) if MANIFEST_PATH.is_file() else {"images": {}, "videos": {}}
    plai_ref = make_ref_data_uri(ROOT / "design" / "assets" / "plai-intro-transparent.png")

    with ThreadPoolExecutor(max_workers=4) as pool:
        futs = {pool.submit(generate_single_image, spec, v_headers, plai_ref, manifest): spec for spec in IMAGE_SPECS}
        for fut in as_completed(futs):
            spec = futs[fut]
            key, url = fut.result()
            manifest.setdefault("images", {})[key] = {"file": spec["file"], "url": url}
            MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False))

    with ThreadPoolExecutor(max_workers=2) as pool:
        futs = {
            pool.submit(
                generate_single_video,
                spec,
                manifest["images"][spec["image_key"]]["url"],
                v_key,
                v_headers,
                c_key,
            ): spec
            for spec in VIDEO_SPECS
        }
        for fut in as_completed(futs):
            key, meta = fut.result()
            manifest.setdefault("videos", {})[key] = meta
            MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False))

    print("=== ALL 4 ECOSYSTEM PAGE AI ASSETS READY ===")


if __name__ == "__main__":
    main()
