"""Frame-exact diagnostic scenes in the shipping browser loop. Set up once, then drive actual keys.
Usage: python qa/lab/scenario.py SCENE TAG [URL] . Output includes contact sheet and telemetry.
"""
import base64, io, json, os, sys
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

scene, tag = sys.argv[1:3]
url = sys.argv[3] if len(sys.argv)>3 else 'http://127.0.0.1:3032/'
root = Path(__file__).resolve().parents[2]
directory = root / 'qa' / 'evidence' / tag
directory.mkdir(parents=True, exist_ok=True)
recipe = json.loads((Path(__file__).parent / 'scenes.json').read_text())[scene]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'), args=['--no-sandbox','--disable-dev-shm-usage'])
    page = browser.new_page(viewport={'width':960,'height':540})
    errors=[]
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script("""let seed=235361; Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    let frame; window.requestAnimationFrame=cb=>{frame=cb;return 1}; window.driveFrames=n=>{for(let i=0;i<n;i++){window.labFrame=(window.labFrame||0)+1;frame(window.labFrame*1000/60+0.001)}};""")
    page.goto(url)
    page.locator('#start:enabled').click()
    page.locator('#next').click(); page.locator('#next').click()
    page.evaluate("""r=>{if(r.stage!==undefined)fight(r.stage,r.wave||0,0);
    const g=state.game; window.g=g; g.p.x=360;g.camera=360;g.p.inv=0;
    for(const e of g.enemies){e.x=720;e.y=579;e.cd=7;e.stun=5}
    if(r.setup)Function('g',r.setup)(g); window.eventsSeen=[]; const send=g.emit;g.emit=(kind,data)=>{eventsSeen.push([labFrame,kind,data]);send(kind,data)};
    window.labFrame=0; stageView.paint(g)}""",recipe)
    samples=[]; frames=[]; held=set()
    for buttons,n in recipe['steps']:
        want=set(buttons.split()) if buttons else set()
        for k in sorted(held-want):page.keyboard.up(k)
        for k in sorted(want-held):page.keyboard.down(k)
        held=want
        page.evaluate('n=>driveFrames(n)',n)
        s=page.evaluate("""()=>{const p=g.p;return {frame:labFrame,score:g.score,mode:state.mode,x:+p.x.toFixed(1),y:+p.y.toFixed(1),face:p.face,hp:p.hp,thread:p.thread,escort:g.escort.hp,pose:p.pose,chain:p.chain,dash:+(p.dash||0).toFixed(2),holding:!!g.holding,hitstop:+g.hitstop.toFixed(3),enemies:g.enemies.map(e=>({type:e.type,x:+e.x.toFixed(1),y:+e.y.toFixed(1),hp:e.hp,wind:+e.wind.toFixed(2),flight:+e.flight.toFixed(2)})),props:g.props.map(o=>[o.type,o.hp]),drops:g.drops.map(d=>d.type),goal:g.goal,notice:g.notice,events:eventsSeen.splice(0)}}""")
        samples.append(s)
        pixels=page.evaluate("document.querySelector('canvas').toDataURL('image/jpeg',.84).split(',')[1]")
        im=Image.open(io.BytesIO(base64.b64decode(pixels))).convert('RGB')
        crop=recipe.get('crop',[100,245,700,535]); im=im.crop(crop); im.thumbnail((300,160))
        frames.append(im)
    w,h=frames[0].size
    sheet=Image.new('RGB',(w*min(4,len(frames)),(h+20)*((len(frames)+3)//4)), '#191b17')
    d=ImageDraw.Draw(sheet)
    for i,im in enumerate(frames):
        x=i%4*w;y=i//4*(h+20);sheet.paste(im,(x,y));d.text((x+4,y+h+2),f"{samples[i]['frame']}f   {recipe['steps'][i][0] or 'release'}",fill='#efddb7')
    sheet.save(directory/(scene+'.jpg'),quality=85)
    (directory/(scene+'.json')).write_text(json.dumps({'scene':scene,'url':url,'samples':samples,'errors':errors},indent=1))
    print(scene,tag,[(s['frame'],s['x'],s['y'],s['pose'],s['hp'],[e['hp'] for e in s['enemies']],s['notice']) for s in samples])
    assert not errors,errors
    browser.close()
