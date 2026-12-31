"""Verifica a rolagem nativa em celular/PWA e a mola visual preservada no desktop.

Os gestos são enviados ao Chromium. A física elástica do Safari depende de
hardware/iOS: o teste garante que o documento não a substitui ou bloqueia.
"""

from os import environ
from sys import argv
from playwright.sync_api import sync_playwright

BASE = argv[1]
ANIM = "() => [...document.querySelectorAll('#main,body > footer')].some(n=>n.getAnimations().some(a=>a.effect?.getKeyframes().some(k=>k.translate?.endsWith(' -13px'))))"
TOP_ANIM = "() => [...document.querySelectorAll('#main,body > header')].some(n=>n.getAnimations().some(a=>a.effect?.getKeyframes().some(k=>k.translate?.endsWith(' 13px'))))"
BOTTOM = "() => document.scrollingElement.scrollHeight - document.scrollingElement.clientHeight - document.scrollingElement.scrollTop"


def pause(page, ms=750):
    page.wait_for_timeout(ms)


def bottom(page):
    page.evaluate("window.scrollTo(0,document.scrollingElement.scrollHeight)")
    pause(page)
    assert page.evaluate(BOTTOM) <= 2


def top(page):
    page.evaluate("window.scrollTo(0,0)")
    pause(page)
    assert page.evaluate("window.scrollY") <= 2


def wheel(page, movement):
    page.mouse.move(page.viewport_size["width"] // 2, page.viewport_size["height"] - 145)
    page.mouse.wheel(0, movement)


def test_desktop(browser, reduced=False, manual=False):
    width, height = 1366, 768
    ctx = browser.new_context(
        viewport={"width": width, "height": height},
        reduced_motion="reduce" if reduced else "no-preference",
    )
    if manual:
        ctx.add_init_script("localStorage.setItem('intuicao.ui-motion.v1','reduce')")
    page = ctx.new_page()
    page.goto(BASE, wait_until="domcontentloaded")
    page.locator('.games button[data-game="light"]').wait_for()
    bottom(page)
    assert not page.evaluate(ANIM), "rolagem programática não deve animar"
    wheel(page, 160)
    if reduced or manual:
        pause(page, 120)
        assert not page.evaluate(ANIM), "movimento reduzido"
    else:
        page.wait_for_function(ANIM, timeout=1500)
        assert page.evaluate(BOTTOM) <= 2
        pause(page, 450)
        assert not page.evaluate(ANIM), "termina sem deslocamento residual"
        assert page.evaluate(BOTTOM) <= 2
        wheel(page, -140)
        pause(page)
        assert page.evaluate(BOTTOM) > 10
        wheel(page, 2000)
        page.wait_for_function(ANIM, timeout=1500)
        pause(page, 450)
        assert page.evaluate(BOTTOM) <= 2
    top(page)
    assert not page.evaluate(TOP_ANIM), "ida ao topo programática não deve animar"
    wheel(page, -160)
    if reduced or manual:
        pause(page, 120)
        assert not page.evaluate(TOP_ANIM), "topo com movimento reduzido"
    else:
        page.wait_for_function(TOP_ANIM, timeout=1500)
        assert page.evaluate("scrollY") <= 2
        pause(page, 750)
        assert not page.evaluate(TOP_ANIM)
        wheel(page, 170)
        pause(page, 750)
        assert page.evaluate("scrollY") > 10
        wheel(page, -2000)
        page.wait_for_function(TOP_ANIM, timeout=1500)
        pause(page, 450)
        assert page.evaluate("scrollY") <= 2
    ctx.close()


NATIVE_SCROLL = """() => ({
    policy: getComputedStyle(document.documentElement).overscrollBehaviorY,
    edges: document.documentElement.hasAttribute('data-scroll-end') ||
           document.documentElement.hasAttribute('data-scroll-start'),
    documentScroller: document.scrollingElement === document.documentElement,
    horizontalOverflow: document.documentElement.scrollWidth > innerWidth
})"""


def native_scroll(page):
    assert page.evaluate(NATIVE_SCROLL) == {
        "policy": "auto",
        "edges": False,
        "documentScroller": True,
        "horizontalOverflow": False,
    }
    assert not page.evaluate(ANIM) and not page.evaluate(TOP_ANIM)


def touch_drag(page, cdp, start, positions, *, x=190):
    cdp.send(
        "Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": start}]}
    )
    for y in positions:
        cdp.send(
            "Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y}]}
        )
        pause(page, 25)
        native_scroll(page)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})


def verify_touch_edges(page, ctx):
    cdp = ctx.new_cdp_session(page)
    dock = page.locator(".app-dock")
    top(page)
    native_scroll(page)
    dock_y = dock.bounding_box()["y"]
    # Arrastar para fora pelo topo; nem o documento nem a barra ganham
    # transformações programadas pelo aplicativo.
    height = page.viewport_size["height"]
    scale = height / 844

    def drag(start, positions):
        touch_drag(page, cdp, round(start * scale), [round(y * scale) for y in positions])

    drag(240, (265, 315, 375))
    pause(page)
    native_scroll(page)
    assert page.evaluate("scrollY") <= 2
    assert abs(dock.bounding_box()["y"] - dock_y) <= 1

    # Arrastar de volta realmente rola o documento, sem uma segunda mola.
    drag(600, (565, 500, 430, 350))
    page.wait_for_function("scrollY > 20")
    pause(page)
    native_scroll(page)
    bottom(page)
    drag(600, (565, 500, 430))
    pause(page)
    native_scroll(page)
    assert page.evaluate(BOTTOM) <= 2
    assert abs(dock.bounding_box()["y"] - dock_y) <= 1

    drag(350, (385, 450, 520, 600))
    page.wait_for_function(f"({BOTTOM})() > 20")
    pause(page)
    native_scroll(page)
    assert abs(dock.bounding_box()["y"] - dock_y) <= 1


def test_native_mobile(browser, width, height, app=False, reduced=False, manual=False):
    ctx = browser.new_context(
        viewport={"width": width, "height": height},
        is_mobile=True,
        has_touch=True,
        reduced_motion="reduce" if reduced else "no-preference",
    )
    if manual:
        ctx.add_init_script("localStorage.setItem('intuicao.ui-motion.v1','reduce')")
    page = ctx.new_page()
    page.goto(BASE + ("?app=1" if app else ""), wait_until="domcontentloaded")
    page.locator('.games button[data-game="light"]').wait_for()
    verify_touch_edges(page, ctx)
    page.locator('[data-app-tab="config"]').click()
    assert page.locator('[data-app-tab="config"]').get_attribute("aria-current") == "page"
    native_scroll(page)
    ctx.close()


def test_resize(browser):
    ctx = browser.new_context(viewport={"width": 1366, "height": 768})
    page = ctx.new_page()
    page.goto(BASE, wait_until="domcontentloaded")
    page.locator('.games button[data-game="light"]').wait_for()
    top(page)
    assert page.evaluate("document.documentElement.hasAttribute('data-scroll-start')")
    page.set_viewport_size({"width": 390, "height": 844})
    pause(page)
    native_scroll(page)
    bottom(page)
    wheel(page, 160)
    pause(page)
    native_scroll(page)
    page.set_viewport_size({"width": 1366, "height": 768})
    top(page)
    assert page.evaluate("document.documentElement.hasAttribute('data-scroll-start')")
    wheel(page, -160)
    page.wait_for_function(TOP_ANIM, timeout=1500)
    ctx.close()


def test_native_app_modes(browser):
    # Mesmo com uma mídia sem toque, um app instalado não recebe a mola de desktop.
    for suffix, ios_standalone in (("?app=1", False), ("", True)):
        ctx = browser.new_context(viewport={"width": 1366, "height": 768})
        if ios_standalone:
            ctx.add_init_script("Object.defineProperty(navigator,'standalone',{value:true})")
        page = ctx.new_page()
        page.goto(BASE + suffix, wait_until="domcontentloaded")
        page.locator('.games button[data-game="light"]').wait_for()
        top(page)
        native_scroll(page)
        bottom(page)
        wheel(page, 160)
        pause(page)
        native_scroll(page)
        ctx.close()


def test_offline(browser):
    ctx = browser.new_context(
        viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True
    )
    page = ctx.new_page()
    page.goto(BASE + "?app=1", wait_until="domcontentloaded")
    page.locator('.games button[data-game="light"]').wait_for()
    page.wait_for_function("!!navigator.serviceWorker.controller", timeout=60000)
    page.wait_for_function(
        "document.querySelector('#app-offline-status').textContent.includes('preparados')",
        timeout=60000,
    )
    ctx.set_offline(True)
    page.reload(wait_until="domcontentloaded")
    page.locator('.games button[data-game="light"]').wait_for()
    verify_touch_edges(page, ctx)
    page.locator('.games button[data-game="light"]').first.click()
    page.locator("#light-first-phase").click()
    page.locator("#light-first-phase-guide").wait_for()
    native_scroll(page)
    ctx.close()


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=(
                argv[2] if len(argv) > 2 else environ.get("CHROME_BIN", "/usr/bin/google-chrome")
            ),
            headless=True,
            args=["--no-sandbox"],
        )
        for red, manual in ((False, False), (True, False), (False, True)):
            test_desktop(browser, red, manual)
            print("OK desktop: mola visual preservada", red, manual, flush=True)
        for w, h, app, red, manual in (
            (390, 844, False, False, False),
            (390, 844, True, False, False),
            (320, 568, False, False, False),
            (390, 844, True, True, False),
            (390, 844, True, False, True),
        ):
            test_native_mobile(browser, w, h, app, red, manual)
            print("OK toque real emulado: rolagem nativa", w, h, app, red, manual, flush=True)
        test_resize(browser)
        test_native_app_modes(browser)
        print("OK alternância de viewport e modo instalado", flush=True)
        test_offline(browser)
        print("OK PWA offline: rolagem nativa e abertura de partida", flush=True)
        browser.close()
