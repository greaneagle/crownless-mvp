"""Build the Stonebridge art lab in a new directory from a Crownless checkout."""
import argparse
import json
from pathlib import Path
import re
import shutil
import sys
import tempfile

sys.dont_write_bytecode = True
from engine_adapter import PATCHES, edit

LAB = Path(__file__).resolve().parent
SCRIPTS = (
    "sprite-artwork.js", "artwork-loader.js", "stonebridge-art.js", "stonebridge-headgear.js",
    "stonebridge-hair-colour.js", "stonebridge-beards.js", "stonebridge-face-features.js",
    "stonebridge-classic-tempera.js", "stonebridge-menu-hair.js", "stonebridge-reference-face.js",
    "stonebridge-portrait-rig.js", "stonebridge-zoom.js", "stonebridge-workshop.js", "demo.js",
)


def sprite_artwork(directory):
    catalog = {}
    shortcuts = {}
    fields = {
        "hair": ("silhouette", "width", "height", "placement"),
        "beard": ("spriteSilhouette", "spriteWidth", "spriteHeight", "placement"),
    }
    for group in sorted(directory.iterdir()):
        catalog[group.name] = []
        shortcuts[group.name] = {}
        for file in sorted(group.glob("*.json")):
            catalog[group.name].append(file.stem)
            if group.name in fields:
                study = json.loads(file.read_text(encoding="utf-8"))
                shortcuts[group.name][file.stem] = {key: study[key] for key in fields[group.name]}
    data = {"ArtworkIndex": catalog, "SpriteHair": shortcuts["hair"], "SpriteBeard": shortcuts["beard"]}
    return "".join(f"window.stonebridge{key} = {json.dumps(value, separators=(',', ':'))};\n"
                   for key, value in data.items())


def make_page(engine):
    html = (engine / "index.html").read_text(encoding="utf-8")
    html = re.sub(r'<link rel="(?:manifest|apple-touch-icon|icon)"[^>]*>', '', html)
    html = re.sub(r"<title>[^<]+</title>", "<title>Crownless · Stonebridge Art Lab</title>", html, count=1)
    html = re.sub(r'<div id="version">[^<]*</div>', '<div id="version">Stonebridge art lab</div>', html, count=1)
    css = '<link rel="stylesheet" href="style.css">'
    html = edit(html, css, css + '\n<link rel="stylesheet" href="demo/controls.css">'
                '\n<link rel="stylesheet" href="demo/stonebridge-workshop.css">')
    anchor = '<script src="data/factions.js" defer></script>'
    controls = "\n".join((LAB / "runtime" / name).read_text(encoding="utf-8")
                         for name in ("controls.html", "stonebridge-workshop.html"))
    html = edit(html, anchor, controls + "\n" + anchor)
    main = '<script src="js/main.js" defer></script>'
    renderer = "\n".join(f'<script src="demo/{name}" defer></script>' for name in SCRIPTS)
    return edit(html, main, renderer + "\n" + main)


def build(engine, output):
    if output.exists():
        raise ValueError(f"{output} already exists. Choose a new output directory.")
    html = make_page(engine)
    # Check every hook before writing any output. An upstream change fails at its own adapter.
    sources = {}
    for name, patch in PATCHES.items():
        try:
            sources[name] = patch((engine / name).read_text(encoding="utf-8"))
        except (ValueError, FileNotFoundError) as error:
            raise ValueError(f"{name}: {error}") from error
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent, prefix=".stonebridge-") as temporary:
        stage = Path(temporary) / "build"
        stage.mkdir()
        for folder in ("js", "data", "packs"):
            shutil.copytree(engine / folder, stage / folder)
        shutil.copyfile(engine / "style.css", stage / "style.css")
        shutil.copytree(LAB.parents[1] / "art" / "vectors", stage / "artwork")  # P14-06: the records live in art/vectors/
        shutil.copytree(LAB / "runtime", stage / "demo", ignore=shutil.ignore_patterns("*.html"))
        (stage / "demo" / "sprite-artwork.js").write_text(sprite_artwork(stage / "artwork"), encoding="utf-8")
        for name, source in sources.items():
            (stage / name).write_text(source, encoding="utf-8")
        (stage / "index.html").write_text(html, encoding="utf-8")
        stage.rename(output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--engine", type=Path, default=LAB.parents[1], help="engine checkout or extracted snapshot")
    parser.add_argument("--output", type=Path, required=True, help="directory to create")
    args = parser.parse_args()
    try:
        build(args.engine.resolve(), args.output.resolve())
    except (ValueError, OSError) as error:
        parser.exit(1, f"Stonebridge build: {error}\n")
    print(f"Built {args.output}")
