"""Render isolated cues through the game's own Web Audio synthesis for A/B listening.

The WAV reel, timing index and peak/RMS values augment real-time gameplay audio.
"""
import argparse
import array
import base64
import json
import math
import os
import wave
from pathlib import Path
from playwright.sync_api import sync_playwright


RENDER = """async names=>{
 const rate=24000, slot=.9, ctx=new OfflineAudioContext(1,Math.ceil(names.length*slot*rate),rate);
 const a=new Soundtrack(); a.ctx=ctx; a.on=true;
 a.master=ctx.createGain(); a.master.gain.value=.29; a.master.connect(ctx.destination);
 a.noise=ctx.createBuffer(1,rate,rate);
 let seed=9103,noise=a.noise.getChannelData(0);
 for(let i=0;i<noise.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;noise[i]=seed/2147483648-1;}
 const signal=names.map((name,i)=>i===0?null:ctx.suspend(i*slot));
 a.fx(names[0]);
 for(let i=1;i<names.length;i++)signal[i].then(()=>{a.fx(names[i]);ctx.resume()});
 const buf=await ctx.startRendering(),f=buf.getChannelData(0),u=new Uint8Array(f.length*2),v=new DataView(u.buffer);
 for(let i=0;i<f.length;i++)v.setInt16(i*2,Math.round(Math.max(-1,Math.min(1,f[i]))*32767),true);
 let binary='';for(let i=0;i<u.length;i+=65536)binary+=String.fromCharCode(...u.subarray(i,i+65536));
 return btoa(binary);
}"""
CUES=["hit","hurt","grab","kick","wood","button","pickup","repair","squeak","clear"]


def run(game,out,names):
    out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM","/usr/bin/chromium"),args=['--no-sandbox'])
        page=browser.new_page()
        page.add_script_tag(path=str(game/'src/audio.js'))
        raw=base64.b64decode(page.evaluate(RENDER,names))
        browser.close()
    with wave.open(str(out/'foley.wav'),'wb') as w:
        w.setparams((1,2,24000,0,'NONE','not compressed'))
        w.writeframes(raw)
    samples=array.array('h');samples.frombytes(raw)
    metrics=[]
    for i,name in enumerate(names):
        ss=samples[i*21600:(i+1)*21600]
        peak=max(map(abs,ss))
        rms=math.sqrt(sum(v*v for v in ss)/len(ss))
        metrics.append({"cue":name,"startSec":round(i*.9,2),"peakDbFS":round(20*math.log10(max(1,peak)/32768),2),
                        "rmsDbFS":round(20*math.log10(max(1,rms)/32768),2)})
    (out/'foley-index.json').write_text(json.dumps(metrics,indent=2))
    print("Rendered",len(names),"unmixed game cues in",out)


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--game',type=Path,required=True)
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--cues',nargs='+',default=CUES)
    a=p.parse_args()
    run(a.game.resolve(),a.out,a.cues)
