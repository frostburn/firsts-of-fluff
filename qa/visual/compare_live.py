"""Pair two full-screen real-time browser recordings with the second build's audio."""
import argparse
import subprocess
import tempfile
from pathlib import Path
from PIL import Image,ImageDraw
from compare import font


def compose(before,after,out):
    out.parent.mkdir(parents=True,exist_ok=True)
    band=Image.new("RGB",(1280,48),(22,24,21));d=ImageDraw.Draw(band)
    d.text((14,13),"Original campaign",font=font(18,True),fill="#ede8dc")
    d.text((654,13),"Release candidate",font=font(18,True),fill="#efc688")
    d.text((1060,17),"Normal speed · release audio",font=font(13),fill="#dacbb4")
    with tempfile.TemporaryDirectory() as tmp:
        labels=Path(tmp)/"labels.png";band.save(labels)
        subprocess.run(["ffmpeg","-v","error","-y","-i",str(before),"-i",str(after),"-loop","1","-i",str(labels),
                        "-filter_complex_threads","2","-filter_complex",
                        "[0:v]scale=640:360,setsar=1[l];[1:v]scale=640:360,setsar=1[r];"
                        "[l][r]hstack=inputs=2:shortest=1,pad=1280:408:0:48[p];"
                        "[p][2:v]overlay=x=0:y=0:shortest=1[v]","-map","[v]","-map","1:a:0","-shortest",
                        "-c:v","libx264","-threads","2","-preset","veryfast","-crf","20","-pix_fmt","yuv420p",
                        "-c:a","aac","-b:a","128k","-movflags","+faststart",str(out)],check=True)
    print("Wrote normal-speed side-by-side film to",out)


if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--before",type=Path,required=True)
    p.add_argument("--after",type=Path,required=True)
    p.add_argument("--out",type=Path,required=True)
    a=p.parse_args()
    compose(a.before,a.after,a.out)
