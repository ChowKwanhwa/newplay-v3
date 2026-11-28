#!/usr/bin/env python3
"""
Generate 12 pure-English (ZERO Chinese characters) collector Plai Zodiac posters
using Visionary API (nano-banana-pro, 9:16, 2K) referenced directly from the
12 official Plai zodiac artworks in public/assets/fortune/plai-zodiac-{0..11}.webp.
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
SRC_DIR = Path(__file__).resolve().parents[1] / "public" / "assets" / "fortune"
OUT_DIR = SRC_DIR / "en"
OUT_DIR.mkdir(parents=True, exist_ok=True)
MANIFEST_PATH = OUT_DIR / "manifest.json"
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

SIGNS = [
    ("01", "ARIES", "JUMP IN FIRST,\nPLAY OUT LOUD!", "FIRST MOVER / GAME EXPLORER", "Bring your spark and explore the next round with Plai."),
    ("02", "TAURUS", "SLOW BUILD,\nPURE ADDICTION.", "STEADY CRAFT / LASTING PASSION", "From one round to a journey—play at your own golden pace."),
    ("03", "GEMINI", "FLIP THE ANGLE,\nDOUBLE THE FUN.", "QUICK WIT / INFINITE REMIX", "Follow curiosity and unlock playful twists with Plai."),
    ("04", "CANCER", "SOFT HEART,\nBRIGHTEST ORBIT.", "WARM BOND / INNER GLOW", "Cozy vibes, genuine crew, and gentle magic every round."),
    ("05", "LEO", "STEP ON STAGE,\nAND SHINE.", "BOLD STYLE / SPOTLIGHT MOMENT", "Bring your signature vibe into NewPlay and own the room."),
    ("06", "VIRGO", "SHARP DETAILS,\nSMOOTH FLOW.", "CLEAN CRAFT / EFFORTLESS WIN", "Turn precision into play and level up every tiny moment."),
    ("07", "LIBRA", "STAY GRACEFUL,\nPLAY IN BALANCE.", "HARMONY / EFFORTLESS POISE", "Find the sweet spot between style, crew, and pure joy."),
    ("08", "SCORPIO", "THE DEEPER YOU GO,\nTHE BETTER IT PLAYS.", "DEEP EXPLORER / MYSTERY SPARK", "Follow your curiosity into NewPlay's next hidden world."),
    ("09", "SAGITTARIUS", "AIM FOR WONDER,\nTRAVEL LIGHT.", "FREE SPIRIT / WILD HORIZON", "Chase new worlds and discover surprises around every corner."),
    ("10", "CAPRICORN", "CLIMB STEADY,\nPLAY HIGHER.", "SUMMIT DRIVE / QUIET POWER", "Every milestone is a new playground—keep rising with Plai."),
    ("11", "AQUARIUS", "BREAK THE MOLD,\nINVENT YOUR LANE.", "FUTURE WAVE / ORIGINAL SPARK", "Test bold ideas and remix the rules in your own universe."),
    ("12", "PISCES", "TURN EVERY MOOD\nINTO A MELODY.", "MUSIC SPARK / DREAM WEAVER", "Where beats, daydreams, and Plai meet for playful magic."),
]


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


def download_bytes(url: str, timeout: int = 120) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def make_ref_data_uri(img_path: Path, max_side: int = 1024) -> str:
    from PIL import Image

    with Image.open(img_path) as im:
        im.thumbnail((max_side, max_side))
        buf = io.BytesIO()
        im.save(buf, format="PNG", optimize=True)
        b64 = base64.b64encode(buf.getvalue()).decode("ascii")
        return f"data:image/png;base64,{b64}"


def save_webp(raw: bytes, target: Path, max_width: int = 900, quality: int = 86) -> None:
    from PIL import Image

    with Image.open(io.BytesIO(raw)) as im:
        if im.width > max_width:
            ratio = max_width / im.width
            im = im.resize((max_width, int(im.height * ratio)), Image.Resampling.LANCZOS)
        if im.mode not in ("RGB", "RGBA"):
            im = im.convert("RGB")
        im.save(target, format="WEBP", quality=quality, method=6)


def main() -> None:
    env = load_dotenv(ROOT / ".env")
    v_key = os.environ.get("VISIONARY_KEY") or env.get("VISIONARY_KEY")
    if not v_key:
        print("ERROR: VISIONARY_KEY not found in .env", file=sys.stderr)
        sys.exit(1)

    v_headers = {
        "Authorization": f"Bearer {v_key}",
        "Content-Type": "application/json",
    }
    manifest: dict = json.loads(MANIFEST_PATH.read_text()) if MANIFEST_PATH.is_file() else {}

    pending: dict[int, str] = {}
    for idx, (num, sign_en, headline, sub, caption) in enumerate(SIGNS):
        out_file = OUT_DIR / f"plai-zodiac-en-{idx}.webp"
        if out_file.is_file() and out_file.stat().st_size > 30_000 and str(idx) in manifest:
            print(f"[skip] zodiac-en-{idx} ({sign_en}) already exists")
            continue

        ref_path = SRC_DIR / f"plai-zodiac-{idx}.webp"
        ref_uri = make_ref_data_uri(ref_path)
        headline_inline = headline.replace("\n", " / ")

        prompt = (
            f"English edition remake of this exact vertical 9:16 collector zodiac poster for {sign_en}. "
            "CRITICAL: Preserve the EXACT 3D white baby elephant mascot Plai, zodiac costume, horns/accessories, facial expression, pose, background environment, elemental visual effects, lighting, color palette, and luxury poster composition from the reference image. "
            "COMPLETELY REMOVE EVERY SINGLE CHINESE CHARACTER from the entire image (including main title, bottom slogans, AND any tiny Chinese glyphs printed on floating cards/talismans—replace any symbols on floating cards with simple glowing stars or geometric emblems). "
            "Replace all poster typography with ultra-crisp, properly spelled English magazine-grade typography ONLY: "
            f"Top-left: blue-green 'newplay' wordmark. Top-right: 'PLAI / ZODIAC {num}'. "
            f"Upper display title: bold clean white '{sign_en}' with subtle translucent oversized '{sign_en}' watermark behind it. "
            f"Lower-left bold vibrant display headline: '{headline_inline}' (two crisp stacked lines matching the original vibrant accent color). "
            f"Small uppercase tag underneath: '{sub}'. "
            f"Small clean white caption line: '{caption}'. "
            "Bottom footer bar: left 'NEWPLAY, PLAY NEW.' and right 'PLAY / CREATE / CONNECT'. "
            "STRICT RULE: ZERO Chinese characters, ZERO Kanji/Hanzi/CJK strokes anywhere in the picture, clean flawless English spelling only."
        )

        payload = {
            "model": "nano-banana-pro",
            "prompt": prompt,
            "images": [ref_uri],
            "size": "9:16",
            "resolution": "2K",
            "client_request_id": f"npv2-zodiac-en-{idx}-{uuid.uuid4().hex[:8]}",
        }
        print(f"[submit {idx+1}/12] {sign_en} (nano-banana-pro 9:16 2K)...")
        resp = api_json(
            "https://api.visionary.beer/v1/images/generations",
            {**v_headers, "Idempotency-Key": f"npv2-zen-{idx}-{uuid.uuid4().hex[:10]}"},
            payload,
        )
        tid = resp["data"][0]["task_id"]
        pending[idx] = tid
        print(f"  -> task_id={tid}")
        time.sleep(0.35)

    start = time.time()
    while pending and time.time() - start < 480:
        time.sleep(5)
        ids = list(pending.values())
        batch = api_json("https://api.visionary.beer/v1/tasks/batch", v_headers, {"ids": ids})
        by_id = {item["id"]: item for item in batch.get("data", [])}
        done = []
        for idx, tid in pending.items():
            item = by_id.get(tid)
            if not item:
                continue
            status = item.get("status")
            if status == "completed":
                url = item["result"]["images"][0]["url"][0]
                raw = download_bytes(url)
                out_file = OUT_DIR / f"plai-zodiac-en-{idx}.webp"
                save_webp(raw, out_file, max_width=900, quality=86)
                manifest[str(idx)] = {"file": out_file.name, "sign": SIGNS[idx][1], "url": url, "task_id": tid}
                MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False))
                print(f"[done {idx+1}/12] {SIGNS[idx][1]} -> {out_file.name} ({out_file.stat().st_size // 1024} KB)")
                done.append(idx)
            elif status == "failed":
                raise RuntimeError(f"English zodiac {idx} ({SIGNS[idx][1]}) failed: {item.get('error')}")
        for k in done:
            pending.pop(k, None)
        if pending:
            remaining = [SIGNS[i][1] for i in sorted(pending)]
            print(f"  ...waiting on {len(remaining)} signs ({', '.join(remaining)}) [{int(time.time() - start)}s]")

    if pending:
        raise TimeoutError(f"Timed out waiting for zodiac tasks: {pending}")
    print("ALL 12 ENGLISH ZODIAC POSTERS READY!")


if __name__ == "__main__":
    main()
