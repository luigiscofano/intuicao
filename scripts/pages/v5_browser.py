"""Fluxos V5 com perfil sintético, seleção de fases real e controles existentes."""
import os
import sys
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

CAMPAIGNS=['light','cut','pacto','sintonia','repasse','foz','refugio','renovo']
DUELS=['desvio','broto','cerco','mosaico','quinhao','estalo','acorde']

def test_selection(page, root):
    for game in CAMPAIGNS+DUELS:
        page.goto(root+'?game='+game, wait_until='networkidle')
        screen=page.locator('.level-screen:visible').first
        if game in CAMPAIGNS:
            screen.locator('.v5-campaign-overview').wait_for()
            tiles=screen.locator('.level-tile,.logic-level')
            assert tiles.count()==80, (game,tiles.count())
            assert screen.locator('.v5-group-toggle').count()>=1
            assert screen.locator('.v5-next-phase').inner_text().startswith('Jogar fase 1')
            screen.locator('.v5-rule-header').click()
            assert screen.locator('.v5-rule-content').is_visible()
            screen.locator('.v5-rule-header').click()
            screen.locator('.v8-difficulty-disclosure summary').click()
            screen.locator('.v5-expand-all').click()
            page.wait_for_function("Array.from(document.querySelectorAll('.level-screen:not([hidden]) .v5-level-grid button')).filter(n => n.getClientRects().length).length===80")
            screen.locator('.v5-filter-button').nth(1).click()
            assert 0<sum(tiles.nth(i).is_visible() for i in range(80))<80
            screen.locator('.v8-phase-direct summary').click()
            screen.locator('.v5-direct-form input').fill('2')
            screen.locator('.v5-direct-button').click()
            assert not screen.is_visible(),game
        else:
            screen.locator('.v5-duel-guide').wait_for()
            assert screen.locator('.v5-duel-setup').count()>=1
            if screen.locator('.v5-setup-shortcut').is_visible():
                screen.locator('.v5-setup-shortcut').click()
            else:
                assert screen.locator('.v5-start-duel:visible').count()>=1
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),game
        print('Seleção V5:',game,flush=True)

def test_profile(page, root, output):
    page.goto(root,wait_until='networkidle')
    page.locator('[data-app-tab=profile]').click()
    page.locator('[data-p-edit]').click()
    page.locator('#v5-atelier:visible').wait_for()
    assert page.locator('dialog[open]').count()==0
    page.locator('#v5-atelier input[name=name]').fill('Exploradora')
    page.locator('#v5-atelier select[name=title]').select_option('Inventor')
    page.locator('#v5-atelier label:has(input[name=color][value=lago])').click()
    page.locator('#v5-atelier label:has(input[name=mascot])').nth(2).click()
    page.locator('#v5-atelier [type=submit]').click()
    page.locator('#v8-profile-home:visible').wait_for()
    page.reload(wait_until='networkidle')
    profile=page.evaluate("JSON.parse(localStorage.getItem('intuicao.profile.local.v1'))")
    assert profile=={'name':'Exploradora','mascot':'bemtevi','color':'lago','title':'Inventor'},profile
    page.locator('[data-p-edit]').click()
    page.locator('#v5-atelier details summary').click()
    with page.expect_download() as dl:page.locator('[data-p-export]').click()
    exported=json.loads(dl.value.path().read_text())
    assert exported['profile']==profile
    page.locator('[data-p-import]').set_input_files(str(dl.value.path()))
    page.wait_for_function("document.querySelector('[data-p-status]').textContent.includes('Perfil carregado')")
    page.screenshot(path=output/'perfil.png')
    page.locator('#v5-atelier header button').click()
    page.locator('#v8-profile-home:visible').wait_for()
    page.locator('[data-app-tab=mesa]').click()
    page.locator('[data-p-share-short]').click()
    link=page.locator('[data-p-url]').input_value()
    assert 'game=light' in link and 'Exploradora' not in link
    page.locator('#v5-share header button').click()
    page.goto(root,wait_until='networkidle')
    page.locator('#catalog-mascots-open').click()
    page.locator('#mascots-dialog[open]').wait_for()
    page.locator('#mascots-dialog [data-fauna]').first.click()
    page.locator('#fauna-dialog[open]').wait_for()
    page.locator('#fauna-dialog img[src$="fauna-green-original.png"]').first.wait_for()
    mask=page.locator('#fauna-dialog img[src$="fauna-green-original.png"]').first.evaluate("el=>getComputedStyle(el).maskImage")
    assert 'fauna-masks-v5/front.svg' in mask,mask
    page.screenshot(path=output/'fauna.png')

if __name__=='__main__':
    root=sys.argv[1];out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=os.environ.get('CHROME_BIN','/usr/bin/google-chrome'))
        for w,h in [(390,844),(1366,768)]:
            with browser.new_context(viewport={'width':w,'height':h},has_touch=w<500,is_mobile=w<500,service_workers='block',accept_downloads=True) as context:
                page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
                test_selection(page,root)
                separate=browser.new_context(viewport={'width':w,'height':h},has_touch=w<500,is_mobile=w<500,service_workers='block',accept_downloads=True)
                target=out/str(w);target.mkdir(exist_ok=True)
                try:test_profile(separate.new_page(),root,target)
                finally:separate.close()
                assert not errors,errors
                print('V5 campanhas, duelos e perfil OK:',w,flush=True)
        browser.close()
