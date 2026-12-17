"""Build a standalone simulator or an offline film renderer."""

import argparse
from base64 import b64encode
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
WEB = ROOT / "web"
TYPES = {
    ".jpg": "image/jpeg",
    ".m4a": "audio/mp4",
    ".png": "image/png",
    ".wasm": "application/wasm",
}


def data_url(mime, content):
    return f"data:{mime};base64,{b64encode(content).decode('ascii')}"


def module(path):
    # Modules loaded from data URLs need bare names in the import map.
    source = re.sub(r"""(from\s+['"])(?:\./|\.\./web/)""", r"\1abyss/", path.read_text(encoding="utf-8"))
    return data_url("text/javascript", source.encode("utf-8"))


def build(film):
    imports = {
        "abyss/" + path.name: module(path)
        for path in sorted(WEB.glob("*.js"))
        if path.name != "entry.js"
    }
    entry = ROOT / "film/capture.js" if film else WEB / "entry.js"
    imports["abyss/entry.js"] = module(entry)

    files = [WEB / "dive.wasm"]
    for folder in ["assets", "atlas", "audio"]:
        files.extend(sorted((WEB / folder).glob("*")))
    resources = {
        path.relative_to(WEB).as_posix(): data_url(TYPES[path.suffix], path.read_bytes())
        for path in files
        if path.suffix in TYPES
    }
    html = (WEB / "index.html").read_text(encoding="utf-8")
    style = (WEB / "style.css").read_text(encoding="utf-8")
    license_text = (WEB / "THREE-LICENSE.txt").read_text(encoding="utf-8")
    scripts = (
        f'<script id="resources" type="application/json">{json.dumps(resources)}</script>\n'
        f'<script type="importmap">{json.dumps({"imports": imports})}</script>\n'
        '<script type="module">import "abyss/entry.js"</script>'
    )
    for marker, replacement in [
        (r'<link\s+rel="stylesheet"\s+href="style\.css"\s*/?>', f"<style>{style}</style>"),
        (r'<script\s+type="module"\s+src="entry\.js"\s*></script>', scripts),
    ]:
        html, count = re.subn(marker, lambda _: replacement, html)
        if count != 1:
            raise ValueError(f"Expected one {marker} in web/index.html")
    return html + f"\n<!--\n{license_text}\n-->\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", nargs="?", type=Path, default=Path("ABYSS.html"))
    parser.add_argument("--film", action="store_true")
    args = parser.parse_args()
    args.destination.write_text(build(args.film), encoding="utf-8")
