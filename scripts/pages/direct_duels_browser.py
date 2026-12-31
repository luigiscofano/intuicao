"""Duelo por toque duplo/teclado, prévias reversíveis, resultados e offline."""

import os, sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright

LEGACY = {
    "desvio": ("#c-start-duel", "#c-board .grid-cell.legal", "#c-board .grid-cell.preview"),
    "broto": ("#b-start", "#b-board [data-b-cell][aria-disabled=false]", "#b-board .b-selected"),
    "cerco": ("#ce-quick-local", "#ce-board button", "#ce-board .ce-preview"),
}
ACTIVE = ["desvio", "broto", "cerco", "mosaico", "quinhao", "estalo", "acorde"]
TARGETS = {
    "mosaico": ".mosaico-cell:enabled",
    "quinhao": ".quinhao-basket:enabled:visible,.quinhao-choice:enabled:visible",
    "estalo": ".estalo-cell:enabled",
    "acorde": ".acorde-cell:enabled,.acorde-pass:enabled",
}


def read(page, game):
    return page.evaluate(
        """game=>{if(game==='desvio'){const x=JSON.parse(localStorage.getItem('intuicao.collection.v1'));return Object.entries(x.sessions).find(([key])=>key.startsWith('desvio:'))?.[1].history.present}
      if(game==='broto'||game==='cerco')return JSON.parse(localStorage.getItem('intuicao.'+game+'.v1')).state;
      return JSON.parse(localStorage.getItem('intuicao.versus.v1')).games[game]}""",
        game,
    )


def cursor(page, game):
    s = read(page, game)
    return s["turn"] if game in LEGACY else s["cursor"]


def by_action(page, action):
    return page.locator("#nv-board [data-action='" + action + "']:enabled:visible").first


def activate(page, selector, touch=False, key=False):
    el = page.locator(selector).first if isinstance(selector, str) else selector
    if key:
        el.focus()
        page.keyboard.press("Enter")
    elif touch:
        el.tap()
    else:
        el.click()


def enter(page, root, game, touch=False, bot=False):
    page.goto(root + "?game=" + game + ("&app=1" if touch else ""), wait_until="domcontentloaded")
    if game == "desvio":
        page.locator("#c-duel-mode").select_option("bot" if bot else "local")
        if bot:
            page.locator("#c-bot-difficulty").select_option("easy")
        activate(page, "#c-start-duel", touch)
    elif game in LEGACY:
        activate(page, "#ce-quick-bot" if bot else LEGACY[game][0], touch)
    else:
        page.locator("#nv-mode").select_option("bot" if bot else "local")
        if bot:
            page.locator("#nv-difficulty").select_option("beginner")
        activate(page, "#nv-start", touch)
    page.locator(".approved-play-surface:visible").wait_for()
    assert (
        page.locator(
            "#b-confirm,#b-cancel,#ce-confirm,#ce-cancel,#nv-confirm,#nv-cancel,#c-confirm,#c-one-click"
        ).count()
        == 0
    ), game


def target(page, game, touch=False, key=False, cerco_move=None):
    if game == "cerco":
        origin, dest = cerco_move or (0, 5)
        activate(page, f'[data-ce-cell="{origin}"]', touch, key)
        return page.locator(f'[data-ce-cell="{dest}"]')
    if game == "desvio":
        el = page.locator(LEGACY[game][1]).first
        return page.locator(f'[data-cell="{el.get_attribute("data-cell")}"]')
    if game == "broto":
        el = page.locator(LEGACY[game][1]).first
        return page.locator(f'[data-b-cell="{el.get_attribute("data-b-cell")}"]')
    el = page.locator(TARGETS[game]).first
    return by_action(page, el.get_attribute("data-action"))


def verify_preview(page, game, touch=False, key=False):
    s = read(page, game)
    before = cursor(page, game)
    el = target(page, game, touch, key)
    activate(page, el, touch, key)
    assert read(page, game) == s, game
    page.keyboard.press("Escape")
    assert read(page, game) == s, game
    el = target(page, game, touch, key)
    activate(page, el, touch, key)
    undo = {"desvio": "#c-undo", "broto": "#b-undo", "cerco": "#ce-undo"}.get(game, "#nv-undo")
    assert page.locator(undo).is_enabled(), game
    activate(page, undo, touch, key)
    assert read(page, game) == s and page.locator("dialog[open]").count() == 0, game
    el = target(page, game, touch, key)
    activate(page, el, touch, key)
    assert cursor(page, game) == before
    # Alterar orientação/direção é uma decisão real, não uma confirmação.
    if game == "mosaico":
        activate(page, page.locator(".mosaico-orientation:enabled").nth(1), touch, key)
        assert cursor(page, game) == before
    if game == "estalo":
        activate(page, page.locator(".estalo-aim-button:enabled").nth(0), touch, key)
        assert cursor(page, game) == before
    activate(page, el, touch, key)
    assert cursor(page, game) == before + 1, (game, read(page, game))


def repeat(page, game, touch=False, key=False):
    el = target(page, game, touch, key)
    before = cursor(page, game)
    activate(page, el, touch, key)
    assert cursor(page, game) == before
    activate(page, el, touch, key)
    assert cursor(page, game) == before + 1


def run(browser, root, out):
    out.mkdir(parents=True, exist_ok=True)
    for width, height, touch in [(390, 844, True), (1280, 900, False)]:
        with browser.new_context(
            viewport={"width": width, "height": height},
            has_touch=touch,
            is_mobile=touch,
            reduced_motion="reduce",
            service_workers="allow" if touch else "block",
        ) as c:
            page = c.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            for game in ACTIVE:
                enter(page, root, game, touch)
                verify_preview(page, game, touch, key=not touch)
                page.screenshot(path=out / f"{width}-{game}.png", animations="disabled")
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), game
                print("PASS direto", width, game, flush=True)
            # Mosaico: orientação diferente não passa turno; tocar a casa confirma,
            # sequência conhecida de 25 peças produz empate.
            page.goto(root + "?game=mosaico")
            page.locator("#nv-mode").select_option("local")
            page.on("dialog", lambda d: d.accept())
            page.locator("#nv-start").click()
            page.locator("dialog[open] [data-dialog-confirm]").click()
            for turn in range(25):
                activate(page, page.locator(".mosaico-orientation:enabled").nth(turn % 4), touch)
                repeat(page, "mosaico", touch)
            page.locator(".versus-victory").wait_for()
            assert "Empate" in page.locator(".vv-winner").inner_text()
            page.screenshot(path=out / f"{width}-mosaico-empate.png", animations="disabled")
            activate(page, "#nv-rematch", touch)
            assert cursor(page, "mosaico") == 0
            # Quinhão: a rodada oferta/escolha usa repetição; a próxima oferta
            # pertence a quem escolheu. A partida termina por pontuação real.
            page.goto(root + "?game=quinhao")
            page.locator("#nv-mode").select_option("local")
            page.locator("#nv-start").click()
            page.locator("dialog[open] [data-dialog-confirm]").click()
            for _ in range(16):
                repeat(page, "quinhao", touch)
            page.locator(".versus-victory").wait_for()
            # Acorde: o passe não é uma ferramenta redundante, e só o segundo
            # toque confirma quando o eixo ficou sem sinos.
            page.goto(root + "?game=acorde")
            page.locator("#nv-mode").select_option("local")
            page.locator("#nv-start").click()
            page.locator("dialog[open] [data-dialog-confirm]").click()
            for cell in [4, 0, 1, 5, 6, 2, 3, 7]:
                action = by_action(
                    page, json.dumps({"type": "cell", "cell": cell}, separators=(",", ":"))
                )
                activate(page, action, touch)
                activate(page, action, touch)
            pass_button = page.locator(".acorde-pass:enabled")
            pass_button.wait_for()
            before = cursor(page, "acorde")
            activate(page, pass_button, touch)
            assert cursor(page, "acorde") == before
            activate(page, pass_button, touch)
            assert cursor(page, "acorde") == before + 1
            # Cerco: bot só responde depois da confirmação, nunca da prévia.
            page.goto(root + "?game=cerco")
            activate(page, "#ce-quick-bot", touch)
            el = target(page, "cerco", touch)
            activate(page, el, touch)
            assert cursor(page, "cerco") == 0
            activate(page, el, touch)
            page.wait_for_function(
                "JSON.parse(localStorage.getItem('intuicao.cerco.v1')).state.turn===2"
            )
            page.wait_for_timeout(500)
            assert cursor(page, "cerco") == 2
            assert not errors, errors
            if touch:
                page.wait_for_function("navigator.serviceWorker.controller!==null", timeout=120000)
                c.set_offline(True)
                # A partida atual será retomável na mesma origem sem rede.
                page.goto(root + "?app=1&game=cerco", wait_until="domcontentloaded")
                page.locator("#ce-resume").click()
                page.locator("#ce-board").wait_for()
                assert cursor(page, "cerco") == 2
                assert page.locator("#ce-confirm,#ce-cancel").count() == 0
                c.set_offline(False)
            print("PASS resultado/IA/offline", width, flush=True)


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=os.environ.get("CHROME_BIN", "/usr/bin/google-chrome")
        )
        run(browser, sys.argv[1].rstrip("/") + "/", Path(sys.argv[2]))
        browser.close()
