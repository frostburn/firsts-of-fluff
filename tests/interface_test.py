"""Check pause, repair, evade, loss, continue, audio and multi-touch menus."""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/'
out=Path(sys.argv[2] if len(sys.argv)>2 else '/tmp/fluff-qa')
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1280,'height':720})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.clock.install()
    page.goto(url);page.locator('#start:enabled').wait_for()
    page.locator('#start').click();page.keyboard.press('Enter');page.keyboard.press('Enter')
    assert page.evaluate("audio.ctx.state")== 'running'
    page.clock.run_for(9000)
    assert page.evaluate("state.game.p.hp < 100 && state.mode==='play'")
    before=page.evaluate('state.game.p.hp');page.keyboard.down('r');page.clock.run_for(100);page.keyboard.up('r');page.clock.run_for(350)
    assert page.evaluate('state.game.p.hp')>before and page.evaluate('state.game.p.thread')==1
    page.clock.run_for(750)
    page.keyboard.down('Space');page.clock.run_for(100)
    assert page.evaluate('state.game.p.dash>0');page.keyboard.up('Space')
    page.keyboard.press('p');assert page.locator('dialog').is_visible()
    frozen=page.evaluate('state.game.time');page.clock.run_for(1800);assert page.evaluate('state.game.time')==frozen
    page.get_by_role('button',name='Controls',exact=True).click();page.get_by_role('button',name='Back',exact=True).click()
    page.get_by_role('button',name='Sound on',exact=True).click();assert page.get_by_role('button',name='Sound off',exact=True).is_visible()
    page.get_by_role('button',name='Resume',exact=True).click()
    for _ in range(10):
        if page.evaluate("state.mode==='loss'"):break
        page.clock.run_for(5000)
    assert page.get_by_role('button',name='Retry encounter').is_visible()
    page.get_by_role('button',name='Retry encounter').click();assert page.evaluate('state.game.p.hp')==100
    page.reload();page.locator('#start:enabled').wait_for();assert 'CONTINUE' in page.locator('#start').inner_text().upper()
    page.locator('#restart').click();page.get_by_role('button',name='Keep checkpoint').click()
    page.locator('#start').click();assert page.locator('#arena').is_visible()
    assert page.evaluate('state.mode')=='play'
    phone=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1)
    mobile=phone.new_page();mobile.on('pageerror',lambda e:errors.append(str(e)))
    mobile.clock.install()
    mobile.goto(url);mobile.locator('#start:enabled').wait_for();mobile.screenshot(path=str(out/'phone-title.png'))
    mobile.locator('#start').tap();mobile.locator('#next').tap();mobile.locator('#next').tap()
    assert mobile.locator('#touch').is_visible()
    cdp=phone.new_cdp_session(mobile)
    pt=[]
    for action in ('right','punch'):
        b=mobile.locator('[data-act="'+action+'"]').bounding_box()
        pt.append({'x':b['x']+b['width']/2,'y':b['y']+b['height']/2,'id':len(pt)+1})
    cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':pt})
    x=mobile.evaluate('state.game.p.x');mobile.clock.run_for(250)
    assert mobile.evaluate('state.game.p.x')>x
    assert mobile.evaluate("keys.has('punch')&&keys.has('right')")
    cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    assert mobile.evaluate('keys.size')==0
    mobile.screenshot(path=str(out/'phone-fight.png'))
    mobile.set_viewport_size({'width':844,'height':390})
    mobile.clock.run_for(300);mobile.screenshot(path=str(out/'phone-landscape.png'))
    assert mobile.evaluate('document.documentElement.scrollWidth===innerWidth')
    mobile.locator('#pause').tap();assert mobile.get_by_role('heading',name='Paused').is_visible()
    assert not errors,errors
    print('PASS: audio, repair, dodge, pause freeze, controls, mute, failure, retry, persisted continue, new-game cancellation, phone portrait and landscape, simultaneous touch input and release.')
    browser.close()
