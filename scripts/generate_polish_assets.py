#!/usr/bin/env python3
"""
Generate 7 bespoke Visionary nano-banana-pro 2K 3D assets for NewPlay v2:
- NewCoin Points (NC) 3D Emblem Logo (1:1)
- NewCoin Token 3D Luxury Medallion Logo (1:1)
- 4 Cooperation Track Collectible Visual Cards (4:3)
- Genesis Nodes Coming Soon 16:9 Hero Visual (16:9)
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
OUT_DIR = Path(__file__).resolve().parents[1] / "public" / "assets" / "generated" / "polish"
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


def download_bytes(url: str, timeout: int = 180) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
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


def save_webp(raw: bytes, target: Path, max_width: int = 1600, quality: int = 90) -> None:
    from PIL import Image

    with Image.open(io.BytesIO(raw)) as im:
        if im.width > max_width:
            ratio = max_width / im.width
            im = im.resize((max_width, int(im.height * ratio)), Image.Resampling.LANCZOS)
        if im.mode not in ("RGB", "RGBA"):
            im = im.convert("RGB")
        im.save(target, format="WEBP", quality=quality, method=6)


SPECS = [
    {
        "key": "newcoin-points-logo",
        "file": "newcoin-points-logo.webp",
        "size": "1:1",
        "max_width": 800,
        "use_plai": False,
        "prompt": (
            "Ultra-premium 3D luxury game-currency emblem logo icon centered cleanly on a solid deep midnight-navy (#071030) background. "
            "A sleek circular beveled glass-and-chrome arcade points medal glowing electric cobalt blue (#234BFF) and vivid neon cyan-mint (#0BE08B), featuring a bold sculpted metallic-white & neon-mint geometric monogram 'NC' embossed cleanly at the center, surrounded by a subtle glowing holographic star-ring rim and crisp glass refraction highlights. "
            "Apple-grade 3D icon render, perfectly centered circular badge filling 80% of frame, razor-sharp edges, studio rim lighting, no extra words, no watermark."
        ),
    },
    {
        "key": "newcoin-token-logo",
        "file": "newcoin-token-logo.webp",
        "size": "1:1",
        "max_width": 800,
        "use_plai": False,
        "prompt": (
            "Ultra-premium 3D luxury Web3 flagship crypto token medallion logo centered cleanly on a solid deep midnight-navy (#071030) background. "
            "A breathtaking octagonal-faceted brushed 24K dopamine-gold (#FFE44D) and emerald-mint (#0BE08B) crystalline ecosystem coin with a radiant sculpted futuristic 'N' / 'NC' geometric emblem glowing from a translucent diamond core, encircled by fine precision metallic grooves and subtle neon-mint plasma refraction. "
            "Luxury high-jewelry meets next-gen gaming token 3D render, perfectly centered filling 80% of frame, ultra-crisp specular highlights, no extra text, no watermark."
        ),
    },
    {
        "key": "coop-card-game",
        "file": "coop-card-game.webp",
        "size": "4:3",
        "max_width": 1200,
        "use_plai": False,
        "prompt": (
            "Ultra-stylish young-fashion 3D collectible editorial hero artwork for a Game Developers partnership card, 4:3 composition. "
            "A glossy futuristic translucent electric-cobalt (#234BFF) and dopamine-yellow (#FFE44D) arcade game controller floating dynamically amidst glowing crystalline pixel blocks, hovering holographic game cartridges, and sweeping neon-mint (#0BE08B) energy trails against a rich sleek midnight-indigo (#08133A) studio backdrop. "
            "Pop-Mart luxury 3D vinyl meets Unreal Engine 5 glossy glass render, dramatic colorful rim lights, ZERO text, ZERO letters, ZERO UI elements."
        ),
    },
    {
        "key": "coop-card-creator",
        "file": "coop-card-creator.webp",
        "size": "4:3",
        "max_width": 1200,
        "use_plai": False,
        "prompt": (
            "Ultra-stylish young-fashion 3D collectible editorial hero artwork for a Content Creators partnership card, 4:3 composition. "
            "A holographic iridescent vinyl disc spinning mid-air with sleek neon-mint (#0BE08B) studio headphones, a glowing golden crystal star prism (#FFE44D), translucent soundwave ribbons, and floating chrome streetwear color swatches against a sleek midnight-indigo (#08133A) studio backdrop. "
            "High-fashion Gen-Z 3D glossy collectible aesthetic, crisp caustics and neon rim light, ZERO text, ZERO letters, ZERO watermarks."
        ),
    },
    {
        "key": "coop-card-tech",
        "file": "coop-card-tech.webp",
        "size": "4:3",
        "max_width": 1200,
        "use_plai": False,
        "prompt": (
            "Ultra-stylish young-fashion 3D collectible editorial hero artwork for a Tech Partners card, 4:3 composition. "
            "A mesmerizing levitating translucent glass-and-chrome AI neural prism cube glowing electric cyan (#59D2FF) and cobalt blue (#234BFF) inside concentric hovering neon-mint (#0BE08B) orbital micro-chip rings and optical light-beams against a rich midnight-navy (#08133A) backdrop. "
            "Sleek Apple-meets-cyberpunk luxury 3D render, razor-sharp glass refraction, ZERO text, ZERO code letters, ZERO watermarks."
        ),
    },
    {
        "key": "coop-card-payment",
        "file": "coop-card-payment.webp",
        "size": "4:3",
        "max_width": 1200,
        "use_plai": False,
        "prompt": (
            "Ultra-stylish young-fashion 3D collectible editorial hero artwork for a Payment & NewPay Partners card, 4:3 composition. "
            "A sleek hovering frosted-iridescent crystal futuristic card prism trimmed in glowing 24K gold (#FFE44D) and cyber-violet (#A855F7) orbiting with luminous translucent glass coins and a sweeping neon-mint (#0BE08B) global light-bridge arc over a sleek midnight-indigo (#08133A) backdrop. "
            "Luxury fintech meets collectible 3D glass art, crisp specular reflections, ZERO text, ZERO numbers, ZERO watermarks."
        ),
    },
    {
        "key": "nodes-coming-soon",
        "file": "nodes-coming-soon.webp",
        "size": "16:9",
        "max_width": 1920,
        "use_plai": True,
        "prompt": (
            "Breathtaking AAA futuristic 16:9 keyframe artwork for a 'Genesis Nodes Coming Soon' reveal page featuring the exact cute white baby elephant mascot Plai from the reference image! "
            "Plai wears a sleek midnight-cobalt and neon-mint futuristic explorer tech-jacket and looks in awe with bright excited eyes toward a colossal levitating translucent crystalline Genesis Node Sphere hovering in a dramatic orbital sanctuary—pulsing with electric cobalt (#234BFF), radiant dopamine-gold (#FFE44D), and neon-mint (#0BE08B) holographic constellations and sweeping aurora rings! "
            "Wide 16:9 composition placing Plai and the giant glowing Genesis Node orb dramatically on the right 58% while keeping deep atmospheric obsidian-midnight (#050B21) space on the left for crisp headline typography. "
            "Epic Unreal Engine 5 volumetric lighting, ultra-crisp 3D vinyl collectible polish, ZERO text, ZERO letters, ZERO watermarks."
        ),
    },
]


def run_one(spec: dict, v_headers: dict[str, str], plai_ref: str, manifest: dict) -> tuple[str, str]:
    key = spec["key"]
    out_file = OUT_DIR / spec["file"]
    existing_url = manifest.get("images", {}).get(key, {}).get("url")
    if out_file.is_file() and out_file.stat().st_size > 15_000 and existing_url:
        print(f"[skip] {key}")
        return key, existing_url

    payload: dict = {
        "model": "nano-banana-pro",
        "prompt": spec["prompt"],
        "size": spec["size"],
        "resolution": "2K",
        "client_request_id": f"npv2-{key}-{uuid.uuid4().hex[:8]}",
    }
    if spec["use_plai"]:
        payload["images"] = [plai_ref]

    print(f"[submit] {key} ({spec['size']} 2K)...")
    resp = api_json(
        "https://api.visionary.beer/v1/images/generations",
        {**v_headers, "Idempotency-Key": f"npv2-pol-{key}-{uuid.uuid4().hex[:8]}"},
        payload,
    )
    tid = resp["data"][0]["task_id"]
    print(f"  -> {key} task_id={tid}")

    start = time.time()
    while time.time() - start < 320:
        time.sleep(4)
        batch = api_json("https://api.visionary.beer/v1/tasks/batch", v_headers, {"ids": [tid]})
        item = (batch.get("data") or [None])[0]
        if not item:
            continue
        status = item.get("status")
        if status == "completed":
            url = item["result"]["images"][0]["url"][0]
            raw = download_bytes(url)
            save_webp(raw, out_file, max_width=spec["max_width"], quality=90)
            print(f"[done] {key} -> {out_file.name} ({out_file.stat().st_size // 1024} KB)")
            return key, url
        if status == "failed":
            raise RuntimeError(f"Failed {key}: {item.get('error')}")
    raise TimeoutError(f"Timed out: {key}")


def main() -> None:
    env = load_dotenv(ROOT / ".env")
    v_key = os.environ.get("VISIONARY_KEY") or env.get("VISIONARY_KEY")
    if not v_key:
        print("ERROR: VISIONARY_KEY missing", file=sys.stderr)
        sys.exit(1)

    v_headers = {"Authorization": f"Bearer {v_key}", "Content-Type": "application/json"}
    manifest: dict = json.loads(MANIFEST_PATH.read_text()) if MANIFEST_PATH.is_file() else {"images": {}}
    plai_ref = make_ref_data_uri(ROOT / "design" / "assets" / "plai-intro-transparent.png")

    with ThreadPoolExecutor(max_workers=7) as pool:
        futs = {pool.submit(run_one, s, v_headers, plai_ref, manifest): s for s in SPECS}
        for fut in as_completed(futs):
            spec = futs[fut]
            key, url = fut.result()
            manifest.setdefault("images", {})[key] = {"file": spec["file"], "url": url}
            MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False))

    print("=== ALL 7 POLISH ASSETS READY ===")


if __name__ == "__main__":
    main()
