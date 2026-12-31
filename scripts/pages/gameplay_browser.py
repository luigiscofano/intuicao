"""Valida a mesa de partida aprovada por gestos na interface real, sem conta ou saves pessoais."""

import json
import os
import sys
from pathlib import Path
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright
from browser import SCREENS

PROFILES = [(320, 568, False), (390, 844, False), (1366, 900, False), (390, 844, True)]


def layout(page, selector):
    return page.evaluate(
        """selector => {
      const board = document.querySelector(selector), section = board.closest('.approved-game-section');
      const surface = section.querySelector('.approved-play-surface');
      const panel = section.querySelector('.action-sidebar');
      const rect = node => node.getBoundingClientRect();
      const overlap = (a, b) => Math.min(a.right, b.right)-Math.max(a.left, b.left)>1 &&
        Math.min(a.bottom, b.bottom)-Math.max(a.top, b.top)>1;
      const visible = node => node.getClientRects().length && !node.closest('[hidden]');
      const b = rect(board), s = rect(surface), p = rect(panel);
      const controls = [...panel.querySelectorAll('button,summary')].filter(visible);
      return { width: Math.round(b.width), height: Math.round(b.height), overflow: document.documentElement.scrollWidth-innerWidth,
        intersects: controls.some(node => overlap(b, rect(node))),
        arrangement: innerWidth>=900 ? p.left>=s.right-1 : p.top>=s.bottom-1,
        controls: controls.length };
    }""",
        selector,
    )


def card(page, game):
    attrs = ["game", "collection", "sintonia", "repasse", "broto", "cerco", "logic", "versus"]
    return page.locator(
        ",".join(f'.games button[data-{attr}="{game}"]:visible' for attr in attrs)
    ).first


def open_game(page, root, game, app):
    # Abre pelo catálogo como o jogador. Reutiliza os seletores de entrada/mesa da suíte principal.
    page.goto(root + ("?app=1" if app else ""), wait_until="domcontentloaded")
    card(page, game).click()
    start, board = SCREENS[game]
    page.locator(start + ":visible").first.click()
    page.locator(board + ":visible").first.wait_for()
    page.locator(".approved-game-heading #category-back:visible").wait_for()
    page.locator(".table-shell-objective:visible").wait_for()
    page.evaluate("document.fonts.ready")
    page.wait_for_timeout(150)
    return board


def run(browser, root, output):
    evidence = []
    for width, height, app in PROFILES:
        with browser.new_context(
            viewport={"width": width, "height": height},
            locale="pt-BR",
            has_touch=width < 500,
            is_mobile=width < 500,
            reduced_motion="reduce",
            service_workers="block",
        ) as context:
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            profile = f'{width}-{"app" if app else "web"}'
            for game in SCREENS:
                board = open_game(page, root, game, app)
                geometry = layout(page, board)
                assert geometry["overflow"] <= 1, (game, profile, geometry)
                assert not geometry["intersects"] and geometry["arrangement"], (
                    game,
                    profile,
                    geometry,
                )
                assert geometry["controls"] >= 3 and geometry["width"] > 100, (
                    game,
                    profile,
                    geometry,
                )
                quick = page.locator(".quick-rules-v2:visible").first
                assert quick.evaluate(
                    "q => q.tagName === 'SECTION' && !!q.getAttribute('aria-labelledby') && !q.querySelector('summary,button,[role=button],[tabindex]')"
                )
                assert quick.locator(".quick-rule-item:visible").count() == 3
                assert quick.locator(".quick-rule-diagram:visible").count() == 3
                assert page.locator(".level-arrow:visible").count() == 0
                assert (
                    page.locator(
                        ":is(#next,#c-next,#s-next,#r-next,#lg-victory-next,#light-victory-next,.level-victory-next):visible"
                    ).count()
                    == 0
                )
                if width >= 390 and game in ["pacto", "mosaico", "sintonia"]:
                    page.screenshot(path=output / f"{profile}-{game}.png", animations="disabled")
                page.locator(".approved-game-heading #category-back").click()
                page.locator("#main>.games:not([hidden])").wait_for()
                assert page.locator("#main>.library-heading-row #category-back").count() == 1
                evidence.append({"game": game, "profile": profile, **geometry})
                print("Mesa V7:", profile, game, flush=True)
            # Estados reais de vitória, ajuda e reinício, não apenas uma tela estática.
            open_game(page, root, "light", app)
            assert page.locator(".readout[data-v7-placeholder=true]").is_hidden()
            mirror = page.locator("#scene").get_by_role("button", name="Espelho", exact=False).first
            for _ in range(31):
                mirror.press("ArrowRight")
            page.get_by_role("button", name="Disparar raios", exact=True).click()
            page.get_by_role("heading", name="Fase concluída").wait_for()
            assert page.locator(".readout[data-v7-placeholder=false]").is_visible()
            assert page.locator("#light-victory-next").is_visible()
            page.screenshot(path=output / f"{profile}-victory.png", animations="disabled")
            page.locator("#light-victory-next").click()
            assert not page.locator("#light-victory-next").is_visible()
            open_game(page, root, "pacto", app)
            quick = page.locator(".quick-rules-v2:visible").first
            assert quick.get_by_role("heading", name="Regras rápidas").is_visible()
            quick.locator(".quick-rule-diagram:visible").first.wait_for()
            assert quick.locator(".quick-rule-diagram:visible").count() == 3
            if not page.locator("#c-rules-sidebar").is_visible():
                page.locator("[data-sidebar-action=help]:visible").first.click()
            page.locator("#c-rules-sidebar:visible").wait_for()
            page.locator("#c-board .grid-cell:not(.fixed)").first.click()
            page.locator("[data-sidebar-action=restart]:visible").first.click()
            page.locator("dialog[open]").wait_for()
            assert "Reiniciar este nível?" in page.locator("dialog[open]").inner_text()
            page.screenshot(path=output / f"{profile}-restart.png", animations="disabled")
            assert not errors, (profile, errors)
    # Resultado real de duelo, com orientação e confirmação nativas.
    with browser.new_context(
        viewport={"width": 390, "height": 844}, reduced_motion="reduce", service_workers="block"
    ) as context:
        page = context.new_page()
        page.goto(root + "?game=mosaico", wait_until="domcontentloaded")
        page.locator("#nv-mode").select_option("local")
        page.locator("#nv-start").click()
        for turn in range(25):
            page.locator(".mosaico-orientation:enabled").nth(turn % 4).click()
            cell = page.locator(".mosaico-cell:enabled").first
            action = cell.get_attribute("data-action")
            cell.click()
            page.locator(".mosaico-cell[data-action='" + action + "']").click()
        page.locator(".versus-victory").wait_for()
        assert "Empate" in page.locator(".vv-winner").inner_text()
        page.screenshot(path=output / "390-mosaico-empate.png", animations="disabled")
    (output / "geometry.json").write_text(json.dumps(evidence, ensure_ascii=False, indent=2))
    print(
        f"Mesa V7: {len(evidence)} partidas verificadas, vitória, ajuda, reinício e empate reais."
    )


if __name__ == "__main__":
    root = sys.argv[1].rstrip("/") + "/"
    output = Path(sys.argv[2])
    output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.environ.get("CHROME_BIN", "/usr/bin/google-chrome")
        )
        run(browser, root, output)
        browser.close()
