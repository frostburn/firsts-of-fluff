"""Make a silent side-by-side motion film from synchronized capture.py samples.

The film shows each input in real time, then again at one-quarter speed. The
original real-time mixes are in each build's separate arena.webm recording.
"""
import argparse
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

SAMPLES = [("walk","Walking"),("punch","Jab at contact"),("kick","Kick and recoil"),
           ("evade","Evade into traffic"),("throw","Grapple and throw"),("tell","Enemy wind-up")]


def font(size,bold=False):
    face="DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    try:
        return ImageFont.truetype(face,size)
    except OSError:
        return ImageFont.load_default(size=size)


def frame_at(im,i):
    im.seek(min(i,im.n_frames-1))
    return im.convert("RGB").resize((478,328),Image.Resampling.LANCZOS)


def compare(before,after,out):
    out.mkdir(parents=True,exist_ok=True)
    proc=subprocess.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s","960x402",
                           "-framerate","30","-i","pipe:0","-c:v","libx264","-preset","veryfast","-crf","20",
                           "-pix_fmt","yuv420p","-movflags","+faststart",str(out/"motion-comparison.mp4")],
                           stdin=subprocess.PIPE)
    sheet=Image.new("RGB",(960,6*148),(25,26,23))
    sheetdraw=ImageDraw.Draw(sheet)
    title=font(19,True);body=font(13);small=font(11,True)
    for row,(name,label) in enumerate(SAMPLES):
        with Image.open(before/f"{name}.webp") as b,Image.open(after/f"{name}.webp") as a:
            frames=max(b.n_frames,a.n_frames)
            sample=round((frames-1)*.32)
            for x,im in [(0,b),(480,a)]:
                im.seek(min(sample,im.n_frames-1))
                shot=im.convert("RGB")
                # Crop only the principal action for the compact index; the film retains both full shots.
                hh=int(shot.width*.25);top=min(max(0,(shot.height-hh)//2+18),shot.height-hh)
                shot=shot.crop((0,top,shot.width,top+hh)).resize((478,120), Image.Resampling.LANCZOS)
                sheet.paste(shot,(x,row*148+27))
                tag="BASELINE" if x==0 else "RELEASE"
                sheetdraw.text((x+8,row*148+7),f"{tag}    {label}    +{sample*2}f",font=small,fill="#eee9d9")
            for factor in (1,4):
                for i in range(frames):
                    fr=Image.new("RGB",(960,402),(25,26,23))
                    d=ImageDraw.Draw(fr)
                    d.text((10,7),label,fill="#f1e9d8",font=title)
                    speed="Real time" if factor==1 else "Quarter speed"
                    d.text((710,11),f"{speed}   •   input +{i*2:02} frames",fill="#cbbaa0",font=body)
                    d.text((10,39),"ORIGINAL CAMPAIGN",fill="#cbbfa5",font=small)
                    d.text((490,39),"RELEASE CANDIDATE",fill="#e1bd7f",font=small)
                    fr.paste(frame_at(b,i),(0,60));fr.paste(frame_at(a,i),(482,60))
                    buf=fr.tobytes()
                    for _ in range(factor): proc.stdin.write(buf)
                    if i==frames-1:
                        for _ in range(10): proc.stdin.write(buf)
    proc.stdin.close()
    if proc.wait(): raise RuntimeError("Could not encode motion comparison")
    sheet.save(out/"motion-index.jpg",quality=90)
    print("Wrote",out/"motion-comparison.mp4")


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--before",type=Path,required=True)
    p.add_argument("--after",type=Path,required=True)
    p.add_argument("--out",type=Path,required=True)
    a=p.parse_args()
    compare(a.before,a.after,a.out)
