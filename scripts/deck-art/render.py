"""Renders scenes.js to public/deck-art/<id>.png (720px) and <id>-s.png (240px).

Run outside the app's dependencies:
  npm i --prefix /tmp/art three esbuild && NODE_PATH=/tmp/art/node_modules \
    /tmp/art/node_modules/.bin/esbuild scripts/deck-art/scenes.js --bundle --outfile=/tmp/art/b.js
  python3 scripts/deck-art/render.py /tmp/art/b.js     # needs playwright, pillow and Chrome
"""
import base64, io, pathlib, shutil, sys
from PIL import Image
from playwright.sync_api import sync_playwright

out = pathlib.Path(__file__).parents[2] / "public/deck-art"
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=shutil.which("google-chrome"), args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"])
    page = b.new_page()
    page.on("pageerror", lambda e: print("ERR", e))
    page.set_content("<body></body>")
    page.add_script_tag(path=sys.argv[1])
    for name in page.evaluate("artNames"):
        url = page.evaluate("n => { const c = document.createElement('canvas'); renderArt(n, c, 1080); return c.toDataURL() }", name)
        im = Image.open(io.BytesIO(base64.b64decode(url.split(",")[1]))).convert("RGBA")
        im.resize((720, 720), Image.LANCZOS).save(out / f"{name}.png")
        im.resize((240, 240), Image.LANCZOS).save(out / f"{name}-s.png")
