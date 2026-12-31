"""Verifica contornos com os jogos e a ajuda originais, sem modificar regras."""

from pathlib import Path
from sys import argv
from playwright.sync_api import sync_playwright
from gameplay_browser import open_game
from browser import SCREENS

BASE = argv[1].rstrip("/") + "/"
OUT = Path(argv[2])
OUT.mkdir(exist_ok=True)


def corner_check(page):
    return page.evaluate(
        """() => {
      const css={tl:'borderTopLeftRadius',tr:'borderTopRightRadius',bl:'borderBottomLeftRadius',br:'borderBottomRightRadius'};
      return [...document.querySelectorAll('[class*="board-corner-"]')].filter(e=>e.getClientRects().length).every(e=>Object.keys(css).every(k=>!e.classList.contains('board-corner-'+k)||parseFloat(getComputedStyle(e)[css[k]])>0));
    }"""
    )


with sync_playwright() as p:
    for w, h, app in [(320, 568, False), (390, 844, False), (1366, 900, False), (390, 844, True)]:
        for g in SCREENS:
            b = p.chromium.launch(
                executable_path="/tmp/chromium",
                headless=True,
                args=["--no-sandbox", "--disable-dev-shm-usage"],
            )
            c = b.new_context(
                viewport={"width": w, "height": h},
                has_touch=w < 500,
                is_mobile=w < 500,
                reduced_motion="reduce",
                service_workers="block",
            )
            page = c.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            try:
                board = open_game(page, BASE, g, app)
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), (g, w)
                assert corner_check(page), (g, w, "raios")
                q = page.locator(".quick-rules-v2:visible").first
                if q.locator("summary").count():
                    q.locator("summary").click()
                assert q.locator(".quick-rule-diagram:visible").count() == 3
                assert q.locator("svg:not([viewBox])").count() == 0
                if g == "pacto":
                    cell = page.locator('#c-board .grid-cell[data-cell="0"]')
                    cell.click()
                    assert corner_check(page)
                    assert page.locator("#c-board").evaluate(
                        "(e)=>getComputedStyle(e).overflow!=='hidden'"
                    )
                    if app:
                        page.locator("#c-board").screenshot(
                            path=str(OUT / "pacto-area-390-app.png")
                        )
                if g == "mosaico":
                    cell = page.locator("#nv-board .mosaico-cell:not(:disabled)").first
                    if cell.count():
                        cell.click()
                        cell.click()
                    assert corner_check(page)
                assert not errors, (g, w, errors)
                print(w, app, g, "OK", flush=True)
            finally:
                c.close()
                b.close()
