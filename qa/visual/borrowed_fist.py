"""Exercise the detachable bulldog paw from an ordinary street checkpoint.

Inputs come through the actual keyboard. The observation path is read-only.
The recording stops when the projectile has resolved.
"""
import argparse
import io
import json
import os
from functools import partial
from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
from capture import CLOCK, QuietHandler, step

OBS = """()=>{const g=state.game,p=g.p;return {mode:state.mode,time:g.time, px:p.x,py:p.y, face:p.face, 
 hp:p.hp, cd:p.cd, pose:p.pose, loaner:!!p.loaner,projectiles:g.paws.length,drops:g.drops.filter(d=>d.type==='paw'),
 note:g.notice,enemies:g.enemies.map(e=>({type:e.type,x:e.x,y:e.y,hp:e.hp,unsewn:e.unsewn||false}))}}"""


def main(game,out):
    out.mkdir(parents=True,exist_ok=True)
    s=ThreadingHTTPServer(("127.0.0.1",0),partial(QuietHandler,directory=game.resolve()))
    Thread(target=s.serve_forever,daemon=True).start()
    acquired=fired=spaced=False
    log=[]
    snapshots={}
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM","/usr/bin/chromium"),args=['--no-sandbox'])
        page=browser.new_page(viewport={"width":960,"height":540})
        page.add_init_script(CLOCK)
        page.add_init_script("""localStorage.setItem('fluff.v1.checkpoint','{"stage":0,"wave":1,"score":0}')""")
        page.goto(f"http://127.0.0.1:{s.server_port}/")
        page.locator("#start:enabled").wait_for()
        page.locator("#start").click()
        step(page,1)
        held=set()
        def snap(key):
            if key not in snapshots:
                im=Image.open(io.BytesIO(page.screenshot())).convert('RGB')
                snapshots[key]=im
                im.save(out/f"{key}.jpg",quality=86)
        for turn in range(1200):
            obs=page.evaluate(OBS)
            if obs["mode"]!="play":
                raise AssertionError(obs)
            dog=next((e for e in obs["enemies"] if e["type"]=="bulldog"),None)
            if dog and dog["hp"]>0 and abs(dog["x"]-obs["px"])<170:
                snap("01-intact")
            if obs['drops']:
                snap("02-unsewn")
            if obs['loaner']:
                acquired=True
                snap("03-borrowed")
            if acquired and not obs["loaner"]:
                fired=True
                snap("04-release")
                if not obs["projectiles"]:
                    snap("05-impact")
                    log.append({"step":turn*2,"held":[],"action":None,**obs})
                    break
            enemy=dog if dog and dog["hp"]>0 else next((e for e in obs['enemies'] if e['hp']>0),None)
            if obs["loaner"]:
                enemy=min((e for e in obs["enemies"] if e["hp"]>0),key=lambda e:abs(e["x"]-obs["px"]),default=enemy)
            target=obs['drops'][0] if obs['drops'] else enemy
            if not target:
                raise AssertionError("Lost target before retrieval")
            dx,dy=target["x"]-obs["px"],target["y"]-obs["py"]
            wanted=set(); key=None
            if abs(dx)>74 or (abs(dx)>10 and abs(dy)<36 and obs["face"]*dx<0):
                wanted.add("a" if dx<0 else "d")
            if abs(dy)>12:
                wanted.add("s" if dy>0 else "w")
            if obs['cd']<=0 and abs(dx)<98 and abs(dy)<37:
                key="j" if obs["loaner"] else "l" if obs["drops"] else "k"
            if obs["loaner"]:
                # Make a visible lane for the lob. Turn using the same lateral
                # controls a player uses, then release the stolen paw at range.
                if abs(dx)>190:
                    spaced=True
                facing="d" if dx>0 else "a"
                if not spaced:
                    # This checkpoint has open street to the left. Choosing a
                    # new escape side whenever the nearest enemy changes can
                    # alternate direction indefinitely when Bear is flanked.
                    wanted={"a"}
                    key="Space" if obs["cd"]<=0 and abs(dx)<58 else None
                elif obs["face"]*dx<0:
                    wanted={facing}
                    key=None
                else:
                    wanted=set()
                    if abs(dy)>18:
                        wanted.add("s" if dy>0 else "w")
                    key="j" if abs(dy)<27 and obs["cd"]<=0 else None
            for k in held-wanted:
                page.keyboard.up(k)
            for k in wanted-held:
                page.keyboard.down(k)
            held=wanted
            if key:
                page.keyboard.press(key)
            log.append({"step":turn*2,"held":sorted(held),"action":key,**obs})
            step(page,2)
        assert acquired and fired and len(snapshots)==5, list(snapshots)
        browser.close()
    s.shutdown()
    sheet=Image.new("RGB",(960,296),(26,26,23));d=ImageDraw.Draw(sheet)
    for i,(name,shot) in enumerate(snapshots.items()):
        x=i*192
        crop=shot.crop((238,208,698,486))
        sheet.paste(crop.resize((192,126),Image.Resampling.LANCZOS),(x,8))
        sheet.paste(shot.resize((192,108),Image.Resampling.LANCZOS),(x,175))
        d.text((x+5,144),name[3:],fill="#ece0bc")
    sheet.save(out/'sequence.jpg',quality=90)
    (out/'inputs.json').write_text(json.dumps(log,indent=2))
    print("Verified",list(snapshots))


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--game',type=Path,required=True)
    p.add_argument('--out',type=Path,required=True)
    a=p.parse_args()
    main(a.game,a.out)
