"""Record a real-time encounter through keyboard controls with original game audio.

python qa/visual/record.py --game . --out /tmp/film
The camera feed is the game's arena canvas. HUD and touch buttons are DOM layers
outside that feed. Raw WebM, audio envelope, and input log accompany the film.
"""
import argparse
import base64
import hashlib
import json
import math
import os
import subprocess
import time
from functools import partial
from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from capture import QuietHandler, OBSERVE

RECORD = """() => {
  const film = document.querySelector('#canvas').captureStream(30);
  const dest = audio.ctx.createMediaStreamDestination();
  audio.master.connect(dest);
  film.addTrack(dest.stream.getAudioTracks()[0]);
  const rec = new MediaRecorder(film, {mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:2300000});
  let chunks = [];
  rec.ondataavailable=event=>chunks.push(event.data);
  const done=new Promise(resolve=>{
    rec.onstop=()=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(new Blob(chunks,{type:'video/webm'}))};
  });
  window.stopFilm=async()=>{rec.stop();const result=await done;audio.master.disconnect(dest);for(const t of film.getTracks())t.stop();return result};
  rec.start();
}"""


def record(args):
    out=args.out.resolve()
    out.mkdir(parents=True,exist_ok=True)
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(QuietHandler,directory=args.game.resolve()))
    Thread(target=server.serve_forever,daemon=True).start()
    url=f"http://127.0.0.1:{server.server_port}/"
    log=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM","/usr/bin/chromium"),
                                   args=["--no-sandbox","--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required",
                                         "--disable-background-timer-throttling","--disable-renderer-backgrounding"])
        page=browser.new_page(viewport={"width":960,"height":540})
        page.add_init_script("(()=>{let s=7919;Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}})()")
        page.goto(url)
        page.locator("#start:enabled").wait_for()
        page.locator("#start").click()
        while page.evaluate("state.mode")=="story":
            page.keyboard.press("Enter")
        assert page.evaluate("audio.ctx.state")== "running"
        page.evaluate(RECORD)
        start=time.monotonic()
        down=set()
        attacks=0
        next_action=0
        while time.monotonic()-start<args.seconds:
            s=page.evaluate(OBSERVE)
            if s['mode']!='play':
                break
            wanted=set()
            choice=None
            enemies=[e for e in s['enemies'] if e['hp']>0]
            target=min(enemies,key=lambda e:abs(e['x']-s['px'])+abs(e['y']-s['py']), default=None)
            if not target:
                wanted.add("d")
            else:
                dx,dy=target["x"]-s["px"],target["y"]-s["py"]
                if abs(dx)>78:
                    wanted.add("a" if dx<0 else "d")
                if abs(dy)>12:
                    wanted.add("w" if dy<0 else "s")
                if s['time']>=next_action and abs(dx)<103 and abs(dy)<38:
                    if s['hp']<63 and attacks%4==0:
                        choice="r"
                    elif s["holding"]:
                        choice="j"
                    elif attacks%6==0:
                        choice="l"
                    elif attacks%6 in (2,4):
                        choice="k"
                    elif target["wind"] and attacks%3==0:
                        choice="Space"
                    else:
                        choice="j"
                    next_action=s["time"]+(0.52 if choice in ("l","k","r","Space") else 0.32)
                    attacks+=1
            for key in sorted(down-wanted):
                page.keyboard.up(key)
            for key in sorted(wanted-down):
                page.keyboard.down(key)
            down=wanted
            if choice:
                page.keyboard.press(choice)
            log.append({"wallSeconds":round(time.monotonic()-start,3),"simulationSeconds":round(s["time"],3),
                        "move":sorted(wanted),"action":choice,"hp":s["hp"],"enemies":len(enemies)})
            time.sleep(.052)
        raw=base64.b64decode(page.evaluate("()=>stopFilm()"))
        (out/"arena.webm").write_bytes(raw)
        browser.close()
    server.shutdown()
    # User-facing evidence retains the original mix. The independent analysis is
    # mono and normalized to full scale. A quiet sample is not interpreted as a miss.
    packed=subprocess.check_output(["ffmpeg","-v","error","-i",str(out/"arena.webm"),"-vn","-ac","1","-ar","16000","-f","s16le","-"])
    import array
    samples=array.array('h')
    samples.frombytes(packed)
    peak=max(abs(s) for s in samples)
    rms=math.sqrt(sum(s*s for s in samples)/len(samples))
    audit={"actions":log,"sha256":hashlib.sha256(raw).hexdigest(),
           "audio":{"seconds":round(len(samples)/16000,2),"sampleRateForAnalysis":16000,
                    "peakDbFS":round(20*math.log10(max(1,peak)/32768),2),
                    "rmsDbFS":round(20*math.log10(max(1,rms)/32768),2),
                    "fullScaleSamples":sum(abs(s)>=32767 for s in samples)}}
    (out/"arena-inputs.json").write_text(json.dumps(audit,indent=2))
    print(audit['audio'], flush=True)
    assert peak>64 and len(log)>5, "Recording lacks audio or inputs"


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--game",type=Path,required=True)
    p.add_argument("--out",type=Path,required=True)
    p.add_argument("--seconds",type=int,default=16)
    record(p.parse_args())
