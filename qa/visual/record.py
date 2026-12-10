"""Record a real-time encounter through keyboard controls with original game audio.

python qa/visual/record.py --game . --out /tmp/film
The camera feed is the game's arena canvas. HUD and touch buttons are DOM layers
outside that feed. Raw WebM, audio envelope, and input log accompany the film.
"""
import argparse
import base64
import bisect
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
from playwright.sync_api import Error as PlaywrightError, sync_playwright
from capture import QuietHandler, OBSERVE

RECORD = """full => {
  const dest = audio.ctx.createMediaStreamDestination();
  audio.master.connect(dest);
  const film = full ? dest.stream : document.querySelector('#canvas').captureStream(30);
  if (!full) film.addTrack(dest.stream.getAudioTracks()[0]);
  const mimeType = full ? 'audio/webm;codecs=opus' : 'video/webm;codecs=vp8,opus';
  const rec = new MediaRecorder(film, full ? {mimeType} : {mimeType,videoBitsPerSecond:2300000});
  let chunks = [];
  rec.ondataavailable=event=>chunks.push(event.data);
  const done=new Promise(resolve=>{
    rec.onstop=()=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(new Blob(chunks,{type:mimeType}))};
  });
  window.stopFilm=async()=>{rec.stop();const result=await done;audio.master.disconnect(dest);for(const t of film.getTracks())t.stop();return result};
  window.filmEpoch=Date.now()/1000;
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
        viewport_frames=[]
        cdp=page.context.new_cdp_session(page)
        stopped=False
        if args.full_screen:
            def capture(frame):
                if stopped:
                    return
                viewport_frames.append((frame["metadata"]["timestamp"],base64.b64decode(frame["data"])))
                try:
                    cdp.send("Page.screencastFrameAck",{"sessionId":frame["sessionId"]})
                except PlaywrightError:
                    if not stopped:
                        raise
            cdp.on("Page.screencastFrame",capture)
            cdp.send("Page.startScreencast",{"format":"jpeg","quality":75,"maxWidth":960,"maxHeight":540,"everyNthFrame":1})
        page.evaluate(RECORD,args.full_screen)
        epoch=page.evaluate("window.filmEpoch")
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
        if args.full_screen:
            stopped=True
            cdp.remove_listener("Page.screencastFrame",capture)
            cdp.send("Page.stopScreencast")
            page.wait_for_timeout(100)
        media_file=out/("mix.webm" if args.full_screen else "arena.webm")
        media_file.write_bytes(raw)
        browser.close()
    server.shutdown()
    # User-facing evidence retains the original mix. The independent analysis is
    # mono and normalized to full scale. A quiet sample is not interpreted as a miss.
    packed=subprocess.check_output(["ffmpeg","-v","error","-i",str(media_file),"-vn","-ac","1","-ar","16000","-f","s16le","-"])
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
    if args.full_screen:
        # Page.startScreencast captures the HUD and prompts too. Preserve real
        # presentation timestamps by repeating the latest image at each 30Hz tick.
        assert len(viewport_frames)>10, "Too few full-viewport frames"
        viewport_frames.sort(key=lambda frame:frame[0])
        times=[t for t,_ in viewport_frames]
        assert abs(epoch-times[0])<5, "Chrome and recorder timestamps disagree"
        target=out/"full-screen.mp4"
        proc=subprocess.Popen(["ffmpeg","-v","error","-y","-f","image2pipe","-framerate","30","-i","pipe:0",
                               "-i",str(media_file),"-map","0:v:0","-map","1:a:0","-c:v","libx264",
                               "-threads","2","-preset","veryfast","-crf","20","-pix_fmt","yuv420p",
                               "-c:a","aac","-b:a","112k","-shortest","-movflags","+faststart",str(target)],
                              stdin=subprocess.PIPE)
        for i in range(max(1,math.ceil((times[-1]-epoch)*30))):
            j=max(0,bisect.bisect_right(times,epoch+i/30)-1)
            proc.stdin.write(viewport_frames[j][1])
        proc.stdin.close()
        if proc.wait(): raise RuntimeError("Could not encode browser footage with game audio")
        print("Full-screen captured frames:",len(times),"span:",round(times[-1]-times[0],2),flush=True)
    print(audit['audio'], flush=True)
    assert peak>64 and len(log)>5, "Recording lacks audio or inputs"


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--game",type=Path,required=True)
    p.add_argument("--out",type=Path,required=True)
    p.add_argument("--seconds",type=int,default=16)
    p.add_argument("--full-screen",action="store_true",help="also capture the full HUD and encode synchronized MP4")
    record(p.parse_args())
