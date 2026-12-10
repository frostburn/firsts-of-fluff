"""Film the game's normal browser input/render path at a deterministic 60Hz.

python qa/visual/capture.py --game . --out /tmp/visual-evidence
The output includes per-action films, keystone frames, telemetry, and full screens.
Requires the project's Python Playwright, Chromium, and Pillow.
"""
import argparse
import io
import hashlib
import json
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


# Control the browser presentation clock and random sequence, leaving the actual
# app, event handlers, AI, damage, movement, animation and renderer in charge.
CLOCK = """(() => {
 let callbacks=[], t=0, seed=571;
 window.requestAnimationFrame = cb=>{callbacks.push(cb); return callbacks.length};
 window.stepFilm = n=>{while(n--){t+=1000/60;const pending=callbacks; callbacks=[];for(const cb of pending) cb(t)}};
 Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
})()"""
OBSERVE = """() => {let g=state.game,p=g.p;return {mode:state.mode,time:g.time,px:p.x,py:p.y,pose:p.pose, 
 hp:p.hp,strike:p.strike?{age:p.strike.age,contact:p.strike.contact,landed:p.strike.landed}:null,holding:!!g.holding,hitstop:g.hitstop,camera:g.camera, 
 enemies:g.enemies.map(e=>({type:e.type,x:e.x,y:e.y,hp:e.hp,wind:e.wind,slide:e.slide,flight:e.flight}))}}"""


def step(page, n):
    page.evaluate("n=>window.stepFilm(n)", n)


def start(context, url):
    page = context.new_page()
    page.goto(url)
    page.locator("#start:enabled").wait_for()
    page.locator("#start").click()
    for _ in range(12):
        if page.evaluate("state.mode") == "play":
            break
        page.keyboard.press("Enter")
    assert page.evaluate("state.mode") == "play"
    step(page, 1)
    return page


def approach(page, distance):
    page.keyboard.down("d")
    for _ in range(400):
        g = page.evaluate(OBSERVE)
        if min(abs(e["x"] - g["px"]) for e in g["enemies"]) <= distance:
            break
        step(page, 1)
    else:
        raise AssertionError("Failed to get into range")
    page.keyboard.up("d")


def film(page, folder, name, key, frames=32):
    initial = page.evaluate(OBSERVE)
    # The crop is fixed in world space at the initial position. A transparent
    # scale marker would cover the silhouettes, so label frames in a margin.
    center = round(initial["px"] - max(0, min(940, initial["camera"] - 448)))
    left = min(800, max(0, center - 185))
    area = {"x": left, "y": 303, "width": 480, "height": 330}
    if name == "throw":
        # The whole flight and the second target belong in the same fixed shot.
        area = {"x":min(690,max(0,center-160)), "y":246, "width":590,"height":406}
    sequence, telemetry = [], []
    for frame in range(0, frames + 1):
        if key and frame == 1:
            page.keyboard.down(key)
        if key and frame == 3 and name != "walk":
            page.keyboard.up(key)
        if frame:
            step(page, 1)
        if frame % 2:
            continue
        telemetry.append({"frame": frame, **page.evaluate(OBSERVE)})
        im = Image.open(io.BytesIO(page.screenshot(clip=area))).convert("RGB")
        sequence.append(im)
    if key:
        page.keyboard.up(key)
    sequence[0].save(folder/f"{name}.webp", save_all=True, append_images=sequence[1:],
                     duration=33, loop=0, quality=82)
    chosen = [round(i * (len(sequence) - 1) / 5) for i in range(6)]
    sheet = Image.new("RGB", (720, 374), (22, 23, 21))
    draw = ImageDraw.Draw(sheet)
    for i, index in enumerate(chosen):
        x, y = i % 3 * 240, i // 3 * 187
        sheet.paste(sequence[index].resize((240, 165), Image.Resampling.LANCZOS), (x, y))
        draw.text((x+6, y+168), f"{name}   +{index*2:02d}f", fill=(232, 223, 199))
    sheet.save(folder/f"{name}-sheet.jpg", quality=91)
    return telemetry


def cast_sheet(game, out):
    names = ["idle","walk","punch","kick","grab","throw","hurt","repair"]
    for unit in ["rat","bulldog","monkey","rabbit","clown","worker","composite","bunny","cotton","patch","velvet"]:
        names.extend([unit,unit+"-strike"])
    names.extend(["brother","bear"])
    sheet = Image.new("RGB",(1120,600),(37,38,35))
    draw = ImageDraw.Draw(sheet)
    manifest = {}
    for i,name in enumerate(names):
        path = game/"assets"/(name+".webp")
        with Image.open(path) as im:
            im = im.convert("RGBA")
            im.thumbnail((138,123),Image.Resampling.LANCZOS)
            x,y = i%8*140,i//8*150
            sheet.paste(im,(x+(140-im.width)//2,y+124-im.height),im)
            draw.text((x+4,y+131),name,fill="#e1d6b9")
        manifest[name] = hashlib.sha256(path.read_bytes()).hexdigest()
    sheet.save(out/"cast.jpg",quality=89)
    return manifest


def run(args):
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=args.game.resolve()))
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    url = f"http://127.0.0.1:{server.server_port}/"
    data = {"seed":571, "viewport":[1280,720], "input":"Playwright keyboard", "clockHz":60,
            "browser":"Chromium via Playwright (Browser plugin not available)", "clips":{},"errors":[]}
    data["castSha256"] = cast_sheet(args.game, out)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM","/usr/bin/chromium"),
                                     args=["--no-sandbox","--disable-dev-shm-usage"])
        def fresh(mobile=False):
            ctx = browser.new_context(viewport={"width":390 if mobile else 1280,"height":844 if mobile else 720},
                                      has_touch=mobile, is_mobile=mobile, device_scale_factor=1)
            ctx.add_init_script(CLOCK)
            def watch(page):
                page.on("pageerror", lambda e: data["errors"].append(str(e)))
                page.on("console", lambda m: data["errors"].append(m.text) if m.type in ("error","warning") else None)
            ctx.on("page", watch)
            return ctx

        ctx = fresh()
        page = ctx.new_page()
        page.goto(url)
        page.locator("#start:enabled").wait_for()
        page.screenshot(path=str(out/"title.jpg"),quality=88)
        data["title"] = page.title()
        page.locator("#start").click()
        page.screenshot(path=str(out/"story.jpg"),quality=88)
        ctx.close()

        for name, key, distance, duration in [
            ("walk","d",None,34),("punch","j",94,30),("kick","k",99,36),
            ("evade","Space",118,36),("throw","j",75,52),("tell",None,70,62)]:
            if args.only and name not in args.only:
                continue
            ctx = fresh()
            page = start(ctx,url)
            if distance:
                approach(page,distance)
            if name == "tell":
                for _ in range(240):
                    if any((e["wind"] or 0) > 0 for e in page.evaluate(OBSERVE)["enemies"]):
                        break
                    step(page,1)
                else:
                    raise AssertionError("Opening opponent never telegraphed a strike")
            if name == "throw":
                page.keyboard.press("l")
                step(page,20)
                assert page.evaluate("!!state.game.holding"), "Grab failed before throw"
            if name == "walk":
                page.screenshot(path=str(out/"street.jpg"),quality=90)
            data["clips"][name] = film(page, out, name, key, duration)
            ctx.close()

        ctx=fresh(True)
        page=start(ctx,url)
        page.screenshot(path=str(out/"portrait.jpg"),quality=88)
        assert page.locator("#touch").is_visible()
        page.set_viewport_size({"width":844,"height":390})
        step(page,2)
        page.screenshot(path=str(out/"landscape.jpg"),quality=88)
        data["mobileOverflow"] = page.evaluate("document.documentElement.scrollWidth > innerWidth")
        ctx.close()
        browser.close()
    server.shutdown()
    (out/"observations.json").write_text(json.dumps(data,indent=2))
    assert not data["errors"],data["errors"]
    print(f"Captured {len(data['clips'])} keyboard sequences in {out}")


if __name__ == "__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--game",type=Path,required=True)
    parser.add_argument("--out",type=Path,required=True)
    parser.add_argument("--only",nargs="+",choices=["walk","punch","kick","evade","throw","tell"])
    run(parser.parse_args())
