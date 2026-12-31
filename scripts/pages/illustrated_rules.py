"""Valida jogos reais sem alterar dados do jogador ou exigir um dispositivo físico."""

import os, sys
from pathlib import Path
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright
from browser import SCREENS, new_context


def check(browser, base, output):
    for width, height in [(320, 640), (390, 844), (1366, 900)]:
        with new_context(browser, width, height) as ctx:
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            for game, (start, board) in SCREENS.items():
                page.goto(urljoin(base, "?game=" + game), wait_until="domcontentloaded")
                page.locator(start + ":visible").first.click(timeout=16000)
                page.locator(board).wait_for(timeout=16000)
                quick = page.locator(".quick-rules-v2:visible")
                quick.wait_for()
                assert quick.count() == 1, (game, "duplicação")
                assert quick.locator(".quick-rule-item:visible").count() == 3, (game, "regras")
                assert quick.evaluate(
                    "q => q.tagName === 'SECTION' && !!q.getAttribute('aria-labelledby') && !q.querySelector('summary,button,[role=button],[tabindex]')"
                )
                assert quick.locator("svg.quick-rule-diagram:visible").count() == 3, (
                    game,
                    "desenhos",
                )
                help = page.locator("[data-sidebar-action=help]:visible")
                assert help.count() == 1, (game, "ajuda visível")
                # Toda a partida, ações e ajuda respeitam a ordem de leitura.
                layout = page.evaluate(
                    """() => {
                    const b=document.querySelector('.approved-play-surface'), a=document.querySelector('.approved-real-actions'), h=document.querySelector('[data-sidebar-action=help]'), q=document.querySelector('.quick-rules-v2');
                    return {b:b.getBoundingClientRect().top,a:a.getBoundingClientRect().top,h:h.getBoundingClientRect().top,q:q.getBoundingClientRect().top,overflow:document.documentElement.scrollWidth>innerWidth+2};
                }"""
                )
                assert (
                    layout["b"] < layout["a"] < layout["h"] < layout["q"] and not layout["overflow"]
                ), (game, width, layout)
                quick.scroll_into_view_if_needed()
                quick.screenshot(path=output / f"{game}-{width}-rapidas.png")
                opened = page.locator(".approved-game-section .rules-preview:visible")
                if not opened.count():
                    help.click()
                opened.wait_for(timeout=10000)
                assert opened.locator(".rp-details").evaluate("(n)=>n.open"), game
                assert opened.locator(".rp-example svg").count() >= 1
                # Evita recortes ou invasão da coluna de texto nos três diagramas.
                assert quick.evaluate(
                    """q=>[...q.querySelectorAll('li')].every(r=>{
                    const a=r.querySelector('.quick-rule-art').getBoundingClientRect(), t=r.querySelector('.quick-rule-copy').getBoundingClientRect();
                    return a.width>65 && a.height>40 && a.left>=t.right-1 && a.right<=q.getBoundingClientRect().right;
                })"""
                ), (game, width, "colunas")
                if width != 320:
                    opened.scroll_into_view_if_needed()
                    opened.screenshot(path=output / f"{game}-{width}-completo.png")
                assert not errors, errors
                print(game, width, "OK", flush=True)


if __name__ == "__main__":
    out = Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=os.environ.get("CHROME_BIN", "/usr/bin/google-chrome")
        )
        check(browser, sys.argv[1], out)
        browser.close()
