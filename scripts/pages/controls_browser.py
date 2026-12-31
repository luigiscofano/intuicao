"""Verifica a faixa compacta por ações nativas, teclado e estados reais."""

import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from gameplay_browser import open_game, PROFILES


def check(page, root, app, output, name):
    open_game(page, root, "light", app)
    details = page.locator(".v8-more:visible").first
    assert not details.evaluate("n=>n.open")
    assert not page.locator("#original-rules-panel").evaluate("n=>n.open")
    assert page.locator("#original-rules-sidebar").is_hidden()
    page.locator("#original-rules-panel summary").click()
    page.locator("#original-rules-sidebar:visible").wait_for()
    page.locator("#original-rules-panel summary").click()
    assert page.locator("#redo").is_hidden()
    summary = details.locator("summary")
    summary.focus()
    summary.press("Enter")
    assert details.evaluate("n=>n.open")
    assert page.locator("#redo").is_visible() and page.locator("#redo").is_disabled()
    assert page.locator("#toggle-controls").is_visible()
    assert page.locator("#light-phase-copy").is_visible()
    assert "game=light" in page.locator("#light-phase-address").input_value()
    mirror = page.locator("#scene").get_by_role("button", name="Espelho", exact=False).first
    mirror.press("ArrowRight")
    page.locator("#undo").click()
    assert page.locator("#redo").is_enabled()
    page.locator("#redo").click()
    assert page.locator("#undo").is_enabled()
    details.locator("summary").click()
    assert page.locator("#redo").is_hidden()
    page.locator("#hint").click()
    assert page.locator("#hint-text").inner_text().strip()
    page.locator("#reset").click()
    page.locator("dialog[open]").wait_for()
    page.keyboard.press("Escape")
    assert not page.locator("dialog[open]").count()
    page.screenshot(path=output / f"{name}-reflexos.png")
    open_game(page, root, "pacto", app)
    assert page.locator("#c-hint").is_visible()
    assert page.locator("#c-check").is_visible()
    # O avanço da campanha só fica disponível após uma vitória válida; não há setas laterais na mesa atual.
    assert page.locator("#c-next").is_hidden() and page.locator("#c-next").is_disabled()
    assert page.locator(".level-arrow:visible").count() == 0
    assert page.locator("#c-rules-sidebar").is_hidden()
    info = page.locator(".approved-game-heading .game-info-trigger:visible")
    info.click()
    page.locator("#game-info-dialog[open]").wait_for()
    page.locator("#game-info-dialog [data-info-close]").first.click()
    more = page.locator(".v8-more:visible").first
    more.locator("summary").click()
    assert page.locator("#c-redo").is_visible()
    assert page.locator("#c-answer").is_hidden()  # A solução não foi desbloqueada.
    # Três falhas reais desbloqueiam o botão nativo e o menu continua acessível.
    for _ in range(3):
        page.locator("#c-confirm").click()
    assert page.locator("#c-answer").is_visible()
    assert "gabarito" in page.locator("#c-answer").inner_text().lower()
    open_game(page, root, "pacto", app)
    page.locator(".v8-more:visible").first.locator("summary").click()
    assert page.locator("#c-answer").is_visible()
    page.screenshot(path=output / f"{name}-pacto-opcoes.png", full_page=True)
    open_game(page, root, "foz", app)
    assert page.locator("#lg-tools").is_visible()
    assert not page.locator(".v8-hint-slot:visible").count()
    page.goto(root + "?game=light" + ("&app=1" if app else ""), wait_until="domcontentloaded")
    screen = page.locator(".level-screen:visible").first
    screen.locator(".v5-band-heading").first.wait_for()
    assert (
        screen.locator(
            ".v8-phase-direct,.v8-difficulty-disclosure,.v5-direct-form,.v5-difficulty-filters"
        ).count()
        == 0
    )
    page.screenshot(path=output / f"{name}-selecao.png", full_page=True)
    toggle = screen.locator(".v5-group-toggle").last
    toggle.focus()
    toggle.press("Space")
    assert toggle.get_attribute("aria-expanded") == "true"
    screen.locator(".v5-level-grid:visible .level-tile").last.click()
    page.locator(".approved-play-surface:visible").wait_for()
    assert not screen.is_visible()


if __name__ == "__main__":
    root = sys.argv[1].rstrip("/") + "/"
    output = Path(sys.argv[2])
    output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=os.environ.get("CHROME_BIN", "/usr/bin/google-chrome")
        )
        for w, h, app in PROFILES:
            with browser.new_context(
                viewport={"width": w, "height": h},
                has_touch=w < 500,
                is_mobile=w < 500,
                reduced_motion="reduce",
                service_workers="block",
            ) as ctx:
                page = ctx.new_page()
                errors = []
                page.on("pageerror", lambda e: errors.append(str(e)))
                name = f'{w}-{"app" if app else "web"}'
                check(page, root, app, output, name)
                assert not errors, errors
                print("Controles compactos OK:", name, flush=True)
        browser.close()
