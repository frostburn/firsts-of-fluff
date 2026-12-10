"""Frame the first opposing wind-up in each of the 15 official save slots.

Each isolated scenario uses normal Continue, movement and attack controls. A
checkpoint seeds only the starting encounter. This contact sheet supplements
full campaign playthroughs and intentionally does not claim encounter wins.
"""
import argparse
import io
import json
import os
from functools import partial
from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
from capture import CLOCK, OBSERVE, QuietHandler, step


def gallery(game, out):
    out.mkdir(parents=True,exist_ok=True)
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(QuietHandler,directory=game.resolve()))
    Thread(target=server.serve_forever,daemon=True).start()
    url=f"http://127.0.0.1:{server.server_port}/"
    sheet=Image.new("RGB",(960,1000),(20,21,19))
    draw=ImageDraw.Draw(sheet)
    records=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM","/usr/bin/chromium"),
                                   args=["--no-sandbox","--disable-dev-shm-usage"])
        for stage in range(5):
            for wave in range(3):
                ctx=browser.new_context(viewport={"width":960,"height":540})
                ctx.add_init_script(CLOCK)
                checkpoint=json.dumps({"stage":stage,"wave":wave,"score":0})
                ctx.add_init_script(f"localStorage.setItem('fluff.v1.checkpoint',{json.dumps(checkpoint)})")
                page=ctx.new_page()
                page.goto(url)
                page.locator("#start:enabled").wait_for()
                page.locator("#start").click()
                assert page.evaluate("state.game.stage") == stage
                held=set()
                for _ in range(300):
                    s=page.evaluate(OBSERVE)
                    if any((e["wind"] or 0)>0 for e in s["enemies"]):
                        break
                    enemy=min(s["enemies"],key=lambda e:abs(e["x"]-s["px"])+abs(e["y"]-s["py"]))
                    dx,dy=enemy["x"]-s["px"],enemy["y"]-s["py"]
                    wanted=set()
                    if abs(dx)>74:
                        wanted.add("d" if dx>0 else "a")
                    if abs(dy)>12:
                        wanted.add("s" if dy>0 else "w")
                    for k in held-wanted:
                        page.keyboard.up(k)
                    for k in wanted-held:
                        page.keyboard.down(k)
                    held=wanted
                    step(page,2)
                for k in held:
                    page.keyboard.up(k)
                s=page.evaluate(OBSERVE)
                s.update(stage=stage,wave=wave)
                records.append(s)
                im=Image.open(io.BytesIO(page.screenshot())).convert("RGB")
                im.save(out/f"s{stage+1}w{wave+1}.jpg",quality=84)
                x,y=wave*320,stage*200
                sheet.paste(im.resize((320,180),Image.Resampling.LANCZOS),(x,y))
                names=" + ".join(e["type"] for e in s["enemies"])
                draw.text((x+4,y+183),f"{stage+1}.{wave+1}   {names}", fill="#e1d6b9")
                page.keyboard.press("k")
                step(page,36)
                ctx.close()
        browser.close()
    server.shutdown()
    sheet.save(out/"gallery.jpg",quality=88)
    (out/"observations.json").write_text(json.dumps(records,indent=2))
    print("Framed 15 checkpoint encounters in",out,flush=True)


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--game",type=Path,required=True)
    p.add_argument("--out",type=Path,required=True)
    a=p.parse_args()
    gallery(a.game,a.out)
