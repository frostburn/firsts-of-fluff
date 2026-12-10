"""Reproduce the portable HTML build and editable source ZIP with the standard library."""
import base64
import json
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
dist = root / "dist"
dist.mkdir(exist_ok=True)

def asset_url(path):
    mime = {"woff2": "font/woff2", "webp": "image/webp"}[path.suffix[1:]]
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode("ascii")

def portable_html():
    html = (root / "index.html").read_text()
    css = (root / "style.css").read_text()
    css = re.sub(r'url\("assets/([^"]+)"\)', lambda m: 'url("' + asset_url(root / "assets" / m[1]) + '")', css)
    html = html.replace('<link rel="stylesheet" href="style.css" />', "<style>" + css + "</style>")
    images = {p.stem: asset_url(p) for p in sorted((root / "assets").glob("*.webp")) if p.stem != "cover"}
    def inline_script(match):
        script = (root / match[1]).read_text()
        if match[1] == "src/campaign.js":
            script += "\nconst embeddedArt = " + json.dumps(images, separators=(",", ":")) + ";\nFO.imagePath = name => embeddedArt[name];"
        return "<script>" + script + "</script>"
    return re.sub(r'<script src="([^"]+)"></script>', inline_script, html).encode("utf-8")

def write_zip(edition, contents):
    target = dist / f"fists-of-fluff-{edition}.zip"
    with ZipFile(target, "w") as archive:
        for name, data in sorted(contents.items()):
            info = ZipInfo("Fists of Fluff/" + name, (2026, 1, 1, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data)
    with ZipFile(target) as archive:
        assert archive.testzip() is None
    print(f"{target.name}  {target.stat().st_size:,} bytes")

runtime = {"index.html": portable_html(), "LICENSE": (root / "LICENSE").read_bytes(),
           "FONT-LICENSE": (root / "assets/FONT-LICENSE").read_bytes()}
files = [root / name for name in ("index.html", "style.css", "LICENSE", "README.md", ".gitignore")]
for directory in ("assets", "src", "tests", "scripts", "qa"):
    for path in (root / directory).rglob("*"):
        if path.is_file() and not {"__pycache__", "evidence"}.intersection(path.parts):
            files.append(path)
write_zip("browser", runtime)
write_zip("source", {p.relative_to(root).as_posix():p.read_bytes() for p in files})
