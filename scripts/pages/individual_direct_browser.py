"""Ensaios de interação direta nos oito jogos individuais, pelo catálogo real."""
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from gameplay_browser import open_game, PROFILES

GAMES=['light','cut','pacto','sintonia','repasse','foz','refugio','renovo']

def act(page,locator,w):
    if w<500: locator.tap()
    else: locator.click()

def logic_state(page,game):
    return page.evaluate("""game=>{const g=JSON.parse(localStorage.getItem('intuicao.logica.v1')).games[game];const s=g.sessions[g.lastLevelId];return s.states[s.cursor]}""",game)

def logic_level(page,game):
    return page.evaluate("""async game=>{const {CAMPAIGN}=await import(new URL(`logica/games/${game}/campaign.mjs`,document.baseURI));return CAMPAIGN[0]}""",game)

def win(page,game):
    if game in ['foz','refugio','renovo']:
        page.locator('#lg-feedback').filter(has_text='Fase concluída').wait_for()
    elif game=='light':page.get_by_role('heading',name='Fase concluída').wait_for()
    elif game=='pacto':page.locator('#c-status').filter(has_text='Correto! Todas as regras').wait_for()
    elif game=='sintonia':
        page.locator('#s-status.success').filter(has_text='Todos chegaram aos seus destinos').wait_for()
        assert page.locator('#s-arrived').inner_text()=='2 / 2'
    elif game=='repasse':page.locator('#r-status').filter(has_text='Todas as peças retiradas e todas as metas exatas').wait_for()

def check(page,root,game,w,app,output,name):
    open_game(page,root,game,app)
    if game=='light':
        mirror=page.locator('#scene').get_by_role('button',name='Espelho',exact=False).first
        for _ in range(31): mirror.press('ArrowRight')
        act(page,page.get_by_role('button',name='Disparar raios',exact=True),w);win(page,game)
    elif game=='cut':
        grip=page.locator('#scene .cut-grip:visible').first
        first=grip.get_attribute('aria-label')
        grip.press('ArrowRight')
        assert page.locator('#undo').is_enabled()
        act(page,page.locator('#undo'),w)
        assert page.locator('#undo').is_disabled()
        assert page.locator('#confirm').is_visible()
        for _ in range(83):grip.press('ArrowLeft')
        act(page,page.locator('#confirm'),w)
        page.locator('#feedback').filter(has_text='Corte encontrado!').wait_for()
    elif game=='pacto':
        level=page.evaluate("async()=>{const {PACTO_LEVELS}=await import(new URL('pacto-campaign.mjs',document.baseURI));return PACTO_LEVELS[0]}")
        i=level['clues'].index(-1)
        cell=page.locator(f'#c-board [data-cell="{i}"]')
        original=cell.get_attribute('aria-label')
        cycle=[]
        for _ in range(5):
            act(page,cell,w);cycle.append(cell.get_attribute('aria-label'))
        assert len(set(cycle))==5 and cycle[-1]==original,cycle
        for i,clue in enumerate(level['clues']):
            if clue==-1:
                for _ in range([0,2,1,3].index(level['solution'][i])+1):act(page,page.locator(f'#c-board [data-cell="{i}"]'),w)
        win(page,game)
    elif game=='sintonia':
        act(page,page.locator('[data-s-direction=up]'),w);win(page,game)
    elif game=='repasse':
        act(page,page.locator('[data-r-piece]:visible').first,w);win(page,game)
    elif game=='foz':
        assert page.locator('#lg-tools button').count()==0
        level=logic_level(page,game)
        sol=page.evaluate("""async()=>{const {CAMPAIGN}=await import(new URL('logica/games/foz/campaign.mjs',document.baseURI));const {solutionState,neighborsFor}=await import(new URL('logica/games/foz/engine.mjs',document.baseURI));return {arrows:solutionState(CAMPAIGN[0]).arrows,neighbors:Array.from({length:CAMPAIGN[0].width*CAMPAIGN[0].height},(_,i)=>neighborsFor(CAMPAIGN[0],i))}}""")
        i=next(i for i,arr in enumerate(sol['neighbors']) if i!=level['root'] and arr)
        cell=page.locator(f'#lg-board [data-cell="{i}"] .foz-focus')
        for neighbor in sol['neighbors'][i]:
            act(page,cell,w);assert logic_state(page,game)['arrows'][i]==neighbor
        act(page,cell,w);assert logic_state(page,game)['arrows'][i]==-1
        for i,target in enumerate(sol['arrows']):
            if i!=level['root']:
                for _ in range(sol['neighbors'][i].index(target)+1):act(page,page.locator(f'#lg-board [data-cell="{i}"] .foz-focus'),w)
        win(page,game)
    elif game=='refugio':
        assert page.locator('#lg-tools button').count()==0
        level=logic_level(page,game)
        sol=page.evaluate("""async()=>{const {CAMPAIGN}=await import(new URL('logica/games/refugio/campaign.mjs',document.baseURI));const {solutionState}=await import(new URL('logica/games/refugio/engine.mjs',document.baseURI));return solutionState(CAMPAIGN[0]).cells}""")
        i=level['givens'].index(None)
        cell=page.locator(f'#lg-board [data-cell="{i}"] .refugio-hit')
        for value in [0,1,None]:
            act(page,cell,w);assert logic_state(page,game)['cells'][i]==value
        for i,clue in enumerate(level['givens']):
            if clue is None:
                for _ in range(sol[i]+1):act(page,page.locator(f'#lg-board [data-cell="{i}"] .refugio-hit'),w)
        win(page,game)
    elif game=='renovo':
        assert page.locator('#lg-tools button').count()==0
        def piece(i):return page.locator(f'#lg-board [data-cell="{i}"]')
        def draw(a,b):
            act(page,piece(a),w)
            assert logic_state(page,game)['selected']==a,(a,b,logic_state(page,game))
            act(page,piece(b),w)
            assert sorted([a,b]) in logic_state(page,game)['links'],(a,b,logic_state(page,game))
        level=logic_level(page,game)
        # Um trecho curto e outro comprido: remoção direta, undo/redo, teclado e cancelamento.
        draw(1,2);draw(4,24)
        assert logic_state(page,game)['links']==[[1,2],[4,24]]
        target=page.locator('[data-link-from="1"][data-link-to="2"] .renovo-link-hit')
        # A geometria de um path horizontal não tem altura: medir seu ponto real.
        x,y=target.evaluate("el=>{const p=el.getPointAtLength(el.getTotalLength()/2);const point=p.matrixTransform(el.getScreenCTM());return [point.x,point.y]}")
        assert page.evaluate("([x,y])=>!!document.elementFromPoint(x,y)?.closest('[data-renovo-link]')",[x,y])
        if w<500:page.touchscreen.tap(x,y)
        else:page.mouse.click(x,y)
        assert logic_state(page,game)['links']==[[4,24]]
        act(page,page.locator('#lg-undo'),w);assert logic_state(page,game)['links']==[[1,2],[4,24]]
        page.locator('.v8-more summary').click();act(page,page.locator('#lg-redo'),w)
        assert logic_state(page,game)['links']==[[4,24]]
        link=page.locator('[data-link-from="4"][data-link-to="24"]')
        # Arrastar o dedo sobre uma linha existente não é um toque para apagá-la.
        page.locator('#lg-board').scroll_into_view_if_needed()
        path=link.locator('.renovo-link-hit')
        coords=path.evaluate("el=>[0.3,0.7].map(t=>{const p=el.getPointAtLength(el.getTotalLength()*t).matrixTransform(el.getScreenCTM());return [p.x,p.y]})")
        (x1,y1),(x2,y2)=coords
        assert page.evaluate("([x,y])=>!!document.elementFromPoint(x,y)?.closest('[data-renovo-link]')",[x1,y1])
        if w<500:
            cdp=page.context.new_cdp_session(page)
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x1,'y':y1}]})
            cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x2,'y':y2}]})
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            page.mouse.move(x1,y1);page.mouse.down();page.mouse.move(x2,y2,steps=8);page.mouse.up()
        assert logic_state(page,game)['links']==[[4,24]]
        link.focus();link.press('Enter');assert logic_state(page,game)['links']==[]
        act(page,piece(1),w);assert logic_state(page,game)['selected']==1
        page.keyboard.press('Escape');assert logic_state(page,game)['selected'] is None and logic_state(page,game)['links']==[]
        # Desenhar por arraste, com ponteiro real. Móvel usa o CDP de toque.
        a,b=piece(1),piece(2)
        a.scroll_into_view_if_needed()
        aa,bb=a.bounding_box(),b.bounding_box()
        x1,y1=aa['x']+aa['width']/2,aa['y']+aa['height']/2
        x2,y2=bb['x']+bb['width']/2,bb['y']+bb['height']/2
        if w<500:
            cdp=page.context.new_cdp_session(page)
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x1,'y':y1}]})
            for t in [0.25,0.5,0.75,1]:
                cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x1+(x2-x1)*t,'y':y1+(y2-y1)*t}]})
            cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            page.mouse.move(x1,y1);page.mouse.down();page.mouse.move(x2,y2,steps=8);page.mouse.up()
        assert logic_state(page,game)['links']==[[1,2]]
        page.screenshot(path=output/f'{name}-renovo-traco.png')
        for a,b,c in level['solution']:
            for x,y in [(a,b),(b,c)]:
                if sorted([x,y]) not in logic_state(page,game)['links']:draw(x,y)
        expected=sorted(sorted([a,b]) for triple in level['solution'] for a,b in zip(triple,triple[1:]))
        assert logic_state(page,game)=={'links':expected,'selected':None}
        win(page,game)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    page.screenshot(path=output/f'{name}-{game}.png')
    print('Interação direta:',name,game,'OK',flush=True)

if __name__=='__main__':
    root=sys.argv[1].rstrip('/')+'/'
    out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('CHROME_BIN','/usr/bin/google-chrome'))
        for w,h,app in PROFILES:
            with b.new_context(viewport={'width':w,'height':h},has_touch=w<500,is_mobile=w<500,reduced_motion='reduce',service_workers='allow' if app else 'block') as ctx:
                page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
                name=f'{w}-{"app" if app else "web"}'
                if app:
                    page.goto(root+'?app=1',wait_until='domcontentloaded')
                    page.wait_for_function('navigator.serviceWorker.controller!==null',timeout=120000)
                    ctx.set_offline(True)
                for game in GAMES:check(page,root,game,w,app,out,name)
                if app: print('PWA: oito vitórias com rede indisponível',flush=True)
                assert not errors,errors
        b.close()
