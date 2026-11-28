#!/usr/bin/env python3
"""
Generate bespoke 16:9 2K Hero visuals and looping hero videos for NewPlay v2's
5 Game Subpages (/games/, /lieflat/, /jump/, /2048/, /classic/) using Visionary API
(nano-banana-pro + minimax-h3) with Chuhe API (seedance-2.0-anci) fallback for video.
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
OUT_DIR = Path(__file__).resolve().parents[1] / "public" / "assets" / "generated" / "games"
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
        "key": "hub-universe-hero",
        "file": "hub-universe-hero.webp",
        "refs": ["plai"],
        "prompt": (
            "Ultra-stylish AAA next-gen gaming hub wide 16:9 keyframe artwork. "
            "Feature the exact cute white baby elephant mascot Plai from the reference image (same white elephant face, big round pink-lined ears, cute short trunk, expressive confident eyes, signature head tuft), wearing a futuristic electric-cobalt (#234BFF) and neon-mint (#0BE08B) streetwear bomber jacket and chunky luminous sneakers, surfing dynamically on a floating holographic hoverboard through a breathtaking midnight-navy (#060E2A) cyber-arcade universe! "
            "Floating in the 3D space around Plai are iconic glowing pop-vinyl gaming islands and artifacts: an isometric neon purple dorm bunker, crystalline glowing 2048 cubes, floating sky-jump blocks, holographic playing cards, sparkling arcade coins, and sweeping neon-mint and dopamine-yellow (#FFE44D) orbital light rings. "
            "Composition: Plai positioned slightly right-of-center at medium scale with rich atmospheric midnight-blue depth on the left for crisp headline contrast. "
            "Pop-Mart collectible 3D vinyl meets Unreal Engine 5 vibrant lighting, ultra-crisp reflections, ZERO text, ZERO letters, ZERO numbers, ZERO watermarks."
        ),
    },
    {
        "key": "lieflat-dorm-wide",
        "file": "lieflat-dorm-wide.webp",
        "refs": ["plai", "lieflat"],
        "prompt": (
            "Widescreen 16:9 cinematic 3D isometric game showcase artwork inspired by the purple dorm bunker reference and featuring the exact cute white baby elephant mascot Plai from the Plai reference! "
            "Inside a cozy-yet-badass glowing cyber-purple (#4F22B8) and midnight-navy (#080D2B) fortified futuristic dorm room floating in the night sky, Plai is happily tucked under a plush glowing lavender-cobalt blanket with eyes gleaming playfully, holding a glowing holographic tactical tablet while golden coins (#FFE04B) float upward from the upgraded neon bed. "
            "Next to the bed stands a sleek neon-mint (#0BE08B) plasma shield turret firing an electric cyan laser beam toward the heavy armored vault door where cheeky glowing shadow-purple ghosts peek and knock from the dark corridor outside! A glowing mint energy battery generator pulses beside the nightstand. "
            "Composition: Place the hero dorm bunker dramatically on the right 62% of the 16:9 frame while the left side fades smoothly into deep midnight-indigo (#070B26) space for bold yellow typography. "
            "Ultra-polished 3D vinyl toy render with volumetric neon lighting, ZERO text, ZERO letters, ZERO UI overlays."
        ),
    },
    {
        "key": "jump-sky-wide",
        "file": "jump-sky-wide.webp",
        "refs": ["plai"],
        "prompt": (
            "Vibrant bold young-fashion 16:9 3D arcade game keyframe featuring the exact cute white baby elephant mascot Plai from the reference image. "
            "Plai wears a crisp white and neon-mint (#0BE08B) oversized streetwear hoodie and glowing blue sneakers, caught mid-air in an exuberant dynamic leap across a staircase of glossy floating isometric geometric blocks (electric cobalt #234BFF, dopamine yellow #FFE44D, translucent neon cyan) suspended high above dreamy twilight clouds and a deep midnight-blue (#071235) starry sky. "
            "A luminous sweeping rainbow-mint and gold kinetic jump-arc trail curves behind Plai's sneakers with sparkling energy dust particles exploding off the launch platform. "
            "Wide 16:9 composition with generous deep sky space on the left for typography, ultra-crisp 3D Pixar-meets-Pop-Mart render, vibrant rim lights, ZERO text, ZERO letters, ZERO numbers."
        ),
    },
    {
        "key": "puzzle-2048-wide",
        "file": "puzzle-2048-wide.webp",
        "refs": ["plai"],
        "prompt": (
            "Ultra-sleek young-fashion 16:9 3D arcade puzzle keyframe featuring the exact cute white baby elephant mascot Plai from the reference image. "
            "Plai wears a stylish electric-cobalt varsity hoodie and cool translucent cyan cyber-visor goggles pushed slightly up, happily tapping and merging glowing crystalline glass-and-neon 3D puzzle cubes floating above a futuristic holographic midnight-blue 4x4 grid! "
            "The glowing translucent cubes shine in ice-blue, electric cobalt (#234BFF), cyber violet (#7C5CFF), neon mint (#0BE08B), and a brilliant radiating dopamine-gold (#FFE44D) hero cube bursting with golden starlight sparks at the center. "
            "Wide 16:9 layout with the holographic puzzle table and Plai framed crisply on the right-center and clean dark midnight-indigo (#060E2B) atmospheric glow on the left. "
            "High-gloss 3D translucent glass caustics, luxury collectible toy lighting, ZERO text, ZERO letters, ZERO watermarks."
        ),
    },
    {
        "key": "classic-club-wide",
        "file": "classic-club-wide.webp",
        "refs": ["plai"],
        "prompt": (
            "Electrifying young-fashion 16:9 esports card-club showcase artwork featuring the exact cute white baby elephant mascot Plai from the reference image. "
            "Plai wears sleek reflective cobalt-mirror sunglasses and a crisp electric-blue streetwear jacket, leaning confidently over a glowing midnight-navy holographic esports card table while dramatically fanning and tossing iridescent holographic playing cards (spades, hearts, diamonds, clubs symbols glowing in neon gold and cyan) and translucent crystalline strategy tokens into the air! "
            "Behind Plai, dramatic cobalt (#234BFF) and neon-mint (#0BE08B) esports arena spotlights sweep across a sleek dark midnight-blue (#060D28) stadium backdrop with swirling light ribbons. "
            "Wide 16:9 composition with Plai and the card table heroically framed right-of-center and dark moody spotlight space on the left. "
            "Ultra-crisp 3D vinyl collectible style, luxury specular lighting, ZERO text, ZERO words, ZERO watermarks."
        ),
    },
]

VIDEO_SPECS = [
    {
        "key": "hub-universe-loop",
        "image_key": "hub-universe-hero",
        "file": "hub-universe-loop.mp4",
        "prompt": (
            "Silky seamless 3D game hub hero background animation loop from this exact keyframe. "
            "Plai hovers smoothly on the glowing cyber hoverboard with subtle dynamic bobbing and wind ruffling the streetwear jacket; "
            "around Plai, the glowing floating arcade islands, crystal cubes, holographic cards, sparkling gold coins, and neon-mint orbital energy rings drift and rotate smoothly in rich parallax depth. "
            "Camera stays rock-steady with gentle cinematic breathing so foreground typography stays razor-sharp. No hard cuts, no zoom-in."
        ),
    },
    {
        "key": "lieflat-dorm-loop",
        "image_key": "lieflat-dorm-wide",
        "file": "lieflat-dorm-loop.mp4",
        "prompt": (
            "Silky seamless 3D game hero animation loop from this exact midnight dorm bunker keyframe. "
            "Inside the glowing cyber-purple dorm room, Plai rests happily under the blanket tapping the glowing tablet while bright golden coins gently float upward from the bed, "
            "the neon-mint plasma shield turret pulses and fires rhythmic soft cyan energy pulses toward the armored vault door, "
            "the mischievous purple shadow ghosts bob playfully outside the door, and the mint battery generator glows steadily. "
            "Camera stays completely steady with subtle ambient shimmer so foreground hero typography stays crisp. No cuts, no camera zoom."
        ),
    },
]


def generate_single_image(spec: dict, v_headers: dict[str, str], refs_map: dict[str, str], manifest: dict) -> tuple[str, str]:
    key = spec["key"]
    out_file = OUT_DIR / spec["file"]
    existing_url = manifest.get("images", {}).get(key, {}).get("url")
    if out_file.is_file() and out_file.stat().st_size > 20_000 and existing_url:
        print(f"[skip image] {key} already exists ({out_file.stat().st_size // 1024} KB)")
        return key, existing_url

    ref_imgs = [refs_map[r] for r in spec["refs"]]
    payload = {
        "model": "nano-banana-pro",
        "prompt": spec["prompt"],
        "images": ref_imgs,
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
        print(f"[skip video] {key} already exists ({video_file.stat().st_size // 1024} KB)")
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
        print(f"  -> {key} chuhe task_id={tid}")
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

    refs_map = {
        "plai": make_ref_data_uri(ROOT / "design" / "assets" / "plai-intro-transparent.png"),
        "lieflat": make_ref_data_uri(ROOT / "design" / "assets" / "lieflat-dorm-hero.jpg"),
    }

    # 1. Generate all 5 16:9 2K images in parallel
    with ThreadPoolExecutor(max_workers=5) as pool:
        futs = {pool.submit(generate_single_image, spec, v_headers, refs_map, manifest): spec for spec in IMAGE_SPECS}
        for fut in as_completed(futs):
            spec = futs[fut]
            key, url = fut.result()
            manifest.setdefault("images", {})[key] = {"file": spec["file"], "url": url}
            MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False))

    # 2. Generate 2 flagship looping videos in parallel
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

    print("=== ALL GAME PAGE AI ASSETS READY ===")


if __name__ == "__main__":
    main()
