"""Browser playthrough using real inputs and read-only simulation observations.
Run against the local server with python tests/campaign_test.py [url] [evidence_dir].
Requires Python Playwright and a Chromium executable.
"""
import json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/'
out = Path(sys.argv[2] if len(sys.argv)>2 else '/tmp/fluff-qa')
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'), args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1280,'height':720})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda msg:errors.append(msg.text) if msg.type in ('error','warning') else None)
    page.on('response',lambda r:errors.append(f'{r.status} {r.url}') if r.status>=400 else None)
    page.clock.install()
    if os.environ.get('PORTABLE_ONLY'):
        # The release must carry every dependency inside the initial document.
        page.route('**/*',lambda route:route.continue_() if route.request.url==url else route.abort())
    page.goto(url); page.locator('#start:enabled').wait_for()
    assert 'Fists of Fluff' in page.title()
    page.screenshot(path=str(out/'title.png'))
    page.locator('#guide').click(); assert page.get_by_role('dialog').is_visible()
    page.get_by_role('button',name='Back',exact=True).click()
    page.locator('#title-sound').click(); assert 'off' in page.locator('#title-sound').inner_text().lower()
    page.locator('#start').click();page.locator('#next').click();page.locator('#next').click()
    page.keyboard.press('Escape');assert page.get_by_role('heading',name='Paused').is_visible()
    page.get_by_role('button',name='Resume',exact=True).click()
    page.screenshot(path=str(out/'street.png'))
    # Read observations only. Movement, combat, repairs, interactions and story
    # progression go through the public keyboard and button handlers.
    observe="""() => {let g=state.game; if(state.mode!=='play')return {mode:state.mode,stage:state.stage,panel:state.panel};
    const p=g.p;return {mode:'play',stage:g.stage,wave:g.wave,p:{x:p.x,y:p.y,hp:p.hp,thread:p.thread,face:p.face},holding:!!g.holding,
    enemies:g.enemies.filter(e=>e.hp>0).map(e=>({x:e.x,y:e.y,type:e.type,hp:e.hp,phase:e.phase})),props:g.props.filter(o=>o.hp>0),freed:g.freed,carry:g.carry,active:g.active,revolt:g.revolt,goal:g.goal,score:g.score}}"""
    held=set()
    def press(wanted):
        for k in held-wanted:page.keyboard.up(k)
        for k in wanted-held:page.keyboard.down(k)
        held.clear();held.update(wanted)
    seen=set(); stages=set(); scenes=[]; bosses=set(); throws=0; losses=0; carry=False; freed=0; last_key=None
    for tick in range(6000):
        s=page.evaluate(observe);mode=s['mode']
        if mode!='play':
            press(set())
            if mode=='story':
                scenes.append(page.locator('#line').inner_text())
                if 'Four holes' in scenes[-1]:page.screenshot(path=str(out/'button.png'))
                page.keyboard.press('Enter');continue
            if mode=='loss':
                losses+=1
                assert losses<8,('Repeated defeats',last_key)
                page.get_by_role('button',name='Retry encounter').click();continue
            if mode=='ending':break
            raise AssertionError(mode)
        stage,wave=s['stage'],s['wave'];k=(stage,wave)
        if k not in seen:
            print('Encounter',k,'score',s['score'],flush=True);seen.add(k)
        stages.add(stage);p=s['p'];alive=s['enemies'];wanted=set()
        boss=next((e for e in alive if e['type'] in ('bunny','cotton')),None)
        if boss:
            bosses.add((boss['type'],boss['phase']))
            if boss['phase']>0 and not (out/(boss['type']+'.png')).exists():page.screenshot(path=str(out/(boss['type']+'.png')))
        freed=max(freed,s['freed']);carry|=s['carry']
        if s['holding']:
            wanted.add('j');throws+=1
        elif p['hp']<61 and p['thread'] and not s['carry']:
            wanted.add('r')
        else:
            if alive:
                target=min(alive,key=lambda e:abs(e['x']-p['x'])+.8*abs(e['y']-p['y']))
            else:
                objects=[o for o in s['props'] if o['type']=='cage' or (o['type']=='press' and s['revolt'])]
                target=min(objects,key=lambda e:abs(e['x']-p['x'])) if objects else None
            if target:
                dx,dy=target['x']-p['x'],target['y']-p['y']
                if abs(dy)>15:wanted.add('s' if dy>0 else 'w')
                if abs(dx)>81 or (abs(dx)>10 and p['face']*dx<0):wanted.add('d' if dx>0 else 'a')
                if abs(dx)<130 and abs(dy)<48:
                    if not throws and target.get('type')=='rat' and abs(dx)<94:wanted.add('l')
                    else:wanted.add('j' if tick%9<7 else 'k')
            else:wanted.add('d')
        press(wanted);page.clock.run_for(125)
        if last_key!=(stage,wave) and stage>0:page.screenshot(path=str(out/f'stage-{stage+1}.png'))
        last_key=k
    else:raise AssertionError(('Campaign timed out',s))
    assert stages==set(range(5)) and len(seen)==15 and carry and freed==2 and throws
    assert {('bunny',1),('cotton',1),('cotton',2)}<=bosses
    assert any('theirs, kid' in t for t in scenes) and any('keep up' in t.lower() for t in scenes)
    page.screenshot(path=str(out/'ending.png'));page.get_by_role('button',name='Return to title').click()
    page.reload();page.locator('#start:enabled').wait_for();assert 'Play campaign'==page.locator('#start span').first.inner_text().capitalize()
    assert not errors, errors
    print(json.dumps({'completed':True,'encounters':len(seen),'losses':losses,'throws':throws,'freed':freed,'boss_phases':sorted(bosses),'console':errors}))
    browser.close()
