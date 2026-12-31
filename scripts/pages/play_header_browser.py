"""Cabeçalhos reais dos 15 jogos, com os controles nativos e ações de retorno."""

import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from gameplay_browser import open_game
from browser import SCREENS


def check(page, base, game, app, width, out):
    open_game(page, base, game, app)
    heading = page.locator(".approved-game-heading:visible").first
    title = heading.locator(".approved-game-title")
    assert heading.count() == 1
    assert title.inner_text().strip()
    controls = heading.locator(
        "#category-back:visible,.campaign-levels-return:visible,.game-info-trigger:visible"
    )
    boxes = controls.evaluate_all(
        "(els)=>els.map(e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height,x:r.x,y:r.y}})"
    )
    assert boxes and all(
        b["w"] >= 43.9 and b["h"] >= 43.9 and b["x"] >= -1 and b["x"] + b["w"] <= width + 1
        for b in boxes
    ), (game, boxes)
    for i, a in enumerate(boxes):
        for b in boxes[i + 1 :]:
            assert not (
                a["x"] < b["x"] + b["w"] - 1
                and a["x"] + a["w"] > b["x"] + 1
                and a["y"] < b["y"] + b["h"] - 1
                and a["y"] + a["h"] > b["y"] + 1
            ), (game, boxes)
    assert title.evaluate("(e)=>e.scrollWidth<=e.clientWidth+1"), game
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), game
    objective = page.locator(".table-shell-objective:visible").first
    assert (
        objective.bounding_box()["y"]
        >= heading.bounding_box()["y"] + heading.bounding_box()["height"] - 1
    )
    if game in ("light", "acorde") and width != 320:
        page.evaluate("scrollTo(0,0)")
        page.screenshot(path=out / f"{game}-{width}-app{app}.png", animations="disabled")
    info = heading.locator(".game-info-trigger:visible").first
    if info.count():
        info.click()
        page.locator("#game-info-dialog[open]").wait_for()
        page.keyboard.press("Escape")
        page.locator("#game-info-dialog[open]").wait_for(state="hidden")
    levels = heading.locator(".campaign-levels-return:visible")
    if levels.count():
        levels.click()
        page.locator(".level-screen:visible").first.wait_for()
        page.locator(SCREENS[game][0] + ":visible").first.click()
        page.locator(SCREENS[game][1] + ":visible").first.wait_for()
    page.locator(".approved-game-heading:visible>#category-back:visible").first.click()
    page.locator("#main>.games:not([hidden])").wait_for()


if __name__ == "__main__":
    base = sys.argv[1].rstrip("/") + "/"
    out = Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        for width, height, app in [
            (320, 568, False),
            (390, 844, False),
            (1366, 900, False),
            (390, 844, True),
        ]:
            for game in SCREENS:
                b = p.chromium.launch(
                    executable_path=os.environ.get("CHROME_BIN", "/tmp/chromium"),
                    args=["--no-sandbox", "--disable-dev-shm-usage"],
                )
                ctx = b.new_context(
                    viewport={"width": width, "height": height},
                    is_mobile=width < 500,
                    has_touch=width < 500,
                    reduced_motion="reduce",
                    service_workers="block",
                )
                page = ctx.new_page()
                page.set_default_timeout(10000)
                errors = []
                page.on("pageerror", lambda e: errors.append(str(e)))
                try:
                    check(page, base, game, app, width, out)
                    assert not errors, errors
                    print(width, app, game, "OK", flush=True)
                finally:
                    ctx.close()
                    b.close()
    print("PASS 60 / 60", flush=True)
