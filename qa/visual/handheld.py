"""Validate the real touch controls and late-stage HUD at four handheld sizes."""
import argparse
import json
import os
from functools import partial
from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from capture import CLOCK, QuietHandler, step


def inspect(game,out):
    out.mkdir(parents=True,exist_ok=True)
    s=ThreadingHTTPServer(("127.0.0.1",0),partial(QuietHandler,directory=game.resolve()))
    Thread(target=s.serve_forever,daemon=True).start()
    cases=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM","/usr/bin/chromium"),args=['--no-sandbox'])
        for width,height,stage,wave in [(390,844,4,1),(844,390,4,1),(320,568,3,0),(568,320,3,0)]:
            ctx=browser.new_context(viewport={"width":width,"height":height},is_mobile=True,has_touch=True,device_scale_factor=1)
            ctx.add_init_script(CLOCK)
            save=json.dumps({"stage":stage,"wave":wave,"score":0})
            ctx.add_init_script(f"localStorage.setItem('fluff.v1.checkpoint',{json.dumps(save)})")
            page=ctx.new_page()
            page.goto(f"http://127.0.0.1:{s.server_port}/")
            page.locator("#start:enabled").wait_for()
            page.locator("#start").tap()
            step(page,1)
            heights=page.locator("#touch button").evaluate_all("(bs)=>bs.map(b=>b.getBoundingClientRect().height)")
            coords=[]
            for act in ["right","kick"]:
                box=page.locator(f'[data-act="{act}"]').bounding_box()
                coords.append({"id":len(coords)+1,"x":box["x"]+box["width"]/2,"y":box["y"]+box["height"]/2})
            x0=page.evaluate("state.game.p.x")
            cdp=ctx.new_cdp_session(page)
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':coords[:1]})
            step(page,40)
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':coords})
            step(page,16)
            assert page.evaluate("keys.has('right') && keys.has('kick')")
            dx=page.evaluate("state.game.p.x")-x0
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            assert page.evaluate("keys.size")==0 and dx>20
            key=f"{width}x{height}-s{stage+1}w{wave+1}"
            page.screenshot(path=str(out/f"{key}.jpg"),quality=88)
            checks=page.evaluate("""()=>{const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return {x:b.x,y:b.y,bottom:b.bottom,right:b.right}};
             return {overflow:document.documentElement.scrollWidth>innerWidth,hud:r('#hud'),canvas:r('#canvas'),touch:r('#touch')};}""")
            page.locator('#pause').tap()
            assert page.locator('dialog').is_visible()
            page.get_by_role('button',name='Controls',exact=True).tap()
            back=page.get_by_role('button',name='Back',exact=True)
            back.tap()
            page.get_by_role('button',name='Resume',exact=True).tap()
            assert page.evaluate("state.mode")=="play"
            cases.append({"screen":key,"movement":round(dx,2),"smallestButtonHeight":min(heights),**checks})
            assert not checks["overflow"]
            ctx.close()
        browser.close()
    s.shutdown()
    (out/"touch-results.json").write_text(json.dumps(cases,indent=2))
    print("Verified four real multi-touch cases",flush=True)


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--game',type=Path,required=True)
    p.add_argument('--out',type=Path,required=True)
    a=p.parse_args()
    inspect(a.game,a.out)
