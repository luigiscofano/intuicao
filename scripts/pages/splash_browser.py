"""Abertura real, não bloqueante: gesto, teclado, foco, rotas e modo offline."""

import os
import sys
from playwright.sync_api import sync_playwright

SEEN = "intuicao.splash.seen.v1"
MOTION = "intuicao.ui-motion.v1"


def root_entry(page, root, app=False):
    page.goto(root + ("?app=1" if app else ""), wait_until="domcontentloaded")
    splash = page.locator("#intuicao-splash")
    splash.wait_for(timeout=2000)
    assert splash.get_attribute("aria-hidden") == "true"
    assert splash.evaluate("e=>getComputedStyle(e).pointerEvents") == "none"
    assert page.locator(".games [data-game=light]").is_visible()
    return splash


def check(browser, root, width, height, app=False):
    mobile = width < 500
    options = dict(
        viewport={"width": width, "height": height},
        is_mobile=mobile,
        has_touch=mobile,
        service_workers="allow" if app else "block",
    )
    with browser.new_context(**options) as ctx:
        page = ctx.new_page()
        splash = root_entry(page, root, app)
        # Não há bloqueio: a seleção abre com o mesmo primeiro toque/clique.
        card = page.locator(".games [data-game=light]")
        if mobile:
            card.tap()
        else:
            card.click()
        assert splash.count() == 0
        assert page.locator(".level-screen:visible").count() == 1
        page.go_back(wait_until="domcontentloaded")
        assert page.locator(".games [data-game=light]").is_visible()
        assert splash.count() == 0
        # Link direto e recarga não repetem a abertura.
        page.reload(wait_until="domcontentloaded")
        assert splash.count() == 0
        if app:
            page.wait_for_function("navigator.serviceWorker.controller!==null", timeout=120000)
            page.wait_for_function(
                "document.querySelector('#app-offline-status').textContent.includes('preparados')",
                timeout=120000,
            )
            ctx.set_offline(True)
            offline = ctx.new_page()
            splash = root_entry(offline, root, app)
            splash.wait_for(state="detached", timeout=6000)
            assert offline.locator(".games [data-game=cut]").is_visible()
            offline.locator(".games [data-game=cut]").tap()
            assert offline.locator(".level-screen:visible").count() == 1
            offline.close()
    # Sem interação, permanece no momento da palavra final e sai sozinha.
    with browser.new_context(**(options | {"service_workers": "block"})) as ctx:
        page = ctx.new_page()
        splash = root_entry(page, root, app)
        page.wait_for_timeout(1900)
        assert splash.count() == 1
        splash.wait_for(state="detached", timeout=6000)
        assert page.locator(".games [data-game=light]").is_visible()
    print(f"Abertura OK: {width}px, app={app}", flush=True)


def check_accessibility(browser, root):
    for kind in ["system", "manual", "focus", "keyboard", "deep"]:
        with browser.new_context(
            viewport={"width": 390, "height": 844},
            is_mobile=True,
            has_touch=True,
            reduced_motion="reduce" if kind == "system" else "no-preference",
            service_workers="block",
        ) as ctx:
            page = ctx.new_page()
            if kind == "manual":
                page.add_init_script(f"localStorage.setItem('{MOTION}','reduce')")
            if kind in ("focus", "keyboard"):
                splash = root_entry(page, root, True)
                if kind == "focus":
                    page.locator("[data-app-tab=jogos]").focus()
                else:
                    page.keyboard.press("Tab")
                assert splash.count() == 0
            else:
                page.goto(
                    root + ("?game=cut" if kind == "deep" else "?app=1"), wait_until="networkidle"
                )
                assert page.locator("#intuicao-splash").count() == 0
                assert page.evaluate(f"sessionStorage.getItem('{SEEN}')") is None
            print("Acessibilidade/rota:", kind, flush=True)


def check_missing_module(browser, root):
    # O módulo decorativo é async; se não baixar, o catálogo e o primeiro
    # toque funcionam sem aguardar a animação nem o fim do fallback.
    with browser.new_context(
        viewport={"width": 390, "height": 844},
        is_mobile=True,
        has_touch=True,
        service_workers="block",
    ) as ctx:
        page = ctx.new_page()
        page.route("**/app-splash.mjs", lambda route: route.abort())
        page.goto(root + "?app=1", wait_until="domcontentloaded")
        page.locator(".games [data-game=light]").tap()
        assert page.locator(".level-screen:visible").count() == 1
        assert page.locator("#intuicao-splash").count() == 0
        assert page.locator("html").get_attribute("data-splash-gate") != "pending"
        print("Recurso decorativo indisponível: catálogo e toque imediato OK", flush=True)


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=os.environ.get("CHROME_BIN", "/usr/bin/google-chrome"),
            args=["--disable-dev-shm-usage", "--no-sandbox"],
        )
        url = sys.argv[1].rstrip("/") + "/"
        for w, h, app in [(320, 568, True), (390, 844, True), (1366, 900, False)]:
            check(browser, url, w, h, app)
        check_accessibility(browser, url)
        check_missing_module(browser, url)
        browser.close()
