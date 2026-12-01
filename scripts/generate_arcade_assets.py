#!/usr/bin/env python3
"""Generate the 16:9 hero visuals for the Stack and Snake game pages (Visionary nano-banana-pro).

The key is read from VISIONARY_KEY in the environment or the workspace .env. The manifest only
records file names; signed result URLs and task ids are never written to disk.
"""
from __future__ import annotations

import json
import os
import sys
import time
import uuid
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from generate_game_pages_assets import (  # noqa: E402
    OUT_DIR,
    api_json,
    download_bytes,
    load_dotenv,
    make_ref_data_uri,
    save_webp,
)

APP_ROOT = Path(__file__).resolve().parents[1]
WORKSPACE_ENV = Path(__file__).resolve().parents[3] / ".env"
PLAI_REF = APP_ROOT / "public" / "assets" / "brand" / "plai-intro-transparent.png"
MANIFEST = OUT_DIR / "arcade-manifest.json"

SPECS = [
    {
        "key": "stack-tower-wide",
        "file": "stack-tower-wide.webp",
        "prompt": (
            "Bold young-fashion 16:9 3D arcade keyframe featuring the exact cute white baby elephant mascot Plai "
            "from the reference image (same face, big round pink-lined ears, short trunk, head tuft). "
            "Plai wears an oversized amber-orange (#FFB547) and white streetwear puffer jacket and chunky glowing sneakers, "
            "standing proudly on top of a towering stack of glossy translucent glass slabs that rises into a deep midnight-navy "
            "(#060F2D) night sky. Each slab is slightly offset, glowing in warm amber, dopamine yellow (#FFE44D), ice blue and "
            "electric cobalt (#234BFF); a new slab slides in from the side with a motion streak and sliced-off glass shards "
            "tumbling down with sparkles. A perfect-alignment golden ring pulse radiates from the top layer. "
            "Composition: the tower and Plai on the right 55% of the frame, the left side fades into dark midnight-blue space "
            "for large headline typography. Pop-Mart vinyl toy meets Unreal Engine 5 lighting, crisp rim light, "
            "ZERO text, ZERO letters, ZERO numbers, ZERO watermarks."
        ),
    },
    {
        "key": "snake-arena-wide",
        "file": "snake-arena-wide.webp",
        "prompt": (
            "Electrifying 16:9 3D esports arena keyframe featuring the exact cute white baby elephant mascot Plai "
            "from the reference image (same face, big round pink-lined ears, short trunk, head tuft). "
            "Plai wears a sleek violet (#C38BFF) and black tech bomber jacket with a translucent cyber visor, riding on the "
            "head of a long glowing neon-violet segmented snake made of glossy glass orbs that curves boldly across a dark "
            "holographic grid floor. Rival neon snakes in mint (#0BE08B), cyan and amber weave around in sweeping arcs, one "
            "rival bursting into glittering food orbs where it hit Plai's snake body. A hexagonal shield bubble shimmers around "
            "Plai's snake head. Deep midnight-navy (#060F2D) arena with volumetric violet and cobalt spotlights. "
            "Composition: the action on the right 55% of the frame, the left side calm dark space for large headline "
            "typography. Pop-Mart vinyl toy meets Unreal Engine 5 lighting, ZERO text, ZERO letters, ZERO numbers, ZERO watermarks."
        ),
    },
]


def generate(spec: dict, headers: dict[str, str], ref: str) -> str:
    target = OUT_DIR / spec["file"]
    if target.is_file() and target.stat().st_size > 20_000:
        print(f"[skip] {spec['key']} exists")
        return spec["file"]
    payload = {
        "model": "nano-banana-pro",
        "prompt": spec["prompt"],
        "images": [ref],
        "size": "16:9",
        "resolution": "2K",
        "client_request_id": f"npv2-{spec['key']}-{uuid.uuid4().hex[:8]}",
    }
    resp = api_json("https://api.visionary.beer/v1/images/generations", headers, payload)
    tid = resp["data"][0]["task_id"]
    print(f"[submit] {spec['key']}")
    start = time.time()
    while time.time() - start < 360:
        time.sleep(6)
        batch = api_json("https://api.visionary.beer/v1/tasks/batch", headers, {"ids": [tid]})
        item = (batch.get("data") or [None])[0]
        if not item:
            continue
        if item.get("status") == "completed":
            raw = download_bytes(item["result"]["images"][0]["url"][0])
            save_webp(raw, target, max_width=1920, quality=88)
            print(f"[done] {spec['key']} ({target.stat().st_size // 1024} KB)")
            return spec["file"]
        if item.get("status") == "failed":
            raise RuntimeError(f"{spec['key']} failed: {item.get('error')}")
    raise TimeoutError(f"{spec['key']} timed out")


def main() -> None:
    key = os.environ.get("VISIONARY_KEY") or load_dotenv(WORKSPACE_ENV).get("VISIONARY_KEY")
    if not key:
        sys.exit("VISIONARY_KEY missing")
    headers = {"Authorization": f"Bearer {key}", "Content-Type": "application/json"}
    ref = make_ref_data_uri(PLAI_REF)
    done: dict[str, str] = {}
    with ThreadPoolExecutor(max_workers=2) as pool:
        futs = {pool.submit(generate, s, headers, ref): s for s in SPECS}
        for fut in as_completed(futs):
            spec = futs[fut]
            try:
                done[spec["key"]] = fut.result()
            except Exception as exc:  # report and keep the other image
                print(f"[error] {spec['key']}: {exc}", file=sys.stderr)
    MANIFEST.write_text(json.dumps({"model": "nano-banana-pro", "files": done}, indent=2))


if __name__ == "__main__":
    main()
