"""Exercita a borda elástica no catálogo real sem simular a rolagem por Javascript."""

from sys import argv
from playwright.sync_api import sync_playwright

BASE = argv[1]
MOBILE = (390, 844)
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


def test_desktop(browser, width, height, reduced=False, app=False, manual=False):
    ctx = browser.new_context(
        viewport={"width": width, "height": height},
        reduced_motion="reduce" if reduced else "no-preference",
        is_mobile=width < 500,
        has_touch=width < 500,
    )
    if manual:
        ctx.add_init_script("localStorage.setItem('intuicao.ui-motion.v1','reduce')")
    page = ctx.new_page()
    page.goto(BASE + ("?app=1" if app else ""), wait_until="domcontentloaded")
    page.locator('.games button[data-game="light"]').wait_for()
    bottom(page)
    assert not page.evaluate(ANIM), "rolagem programática não deve animar"
    dock = page.locator(".app-dock")
    before = dock.bounding_box()
    wheel(page, 160)
    if reduced or manual:
        pause(page, 120)
        assert not page.evaluate(ANIM), "movimento reduzido"
    else:
        page.wait_for_function(ANIM, timeout=1500)
        if width < 500:
            assert dock.bounding_box()["y"] == before["y"], "barra fixa imóvel"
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
    before = dock.bounding_box()
    wheel(page, -160)
    if reduced or manual:
        pause(page, 120)
        assert not page.evaluate(TOP_ANIM), "topo com movimento reduzido"
    else:
        page.wait_for_function(TOP_ANIM, timeout=1500)
        if width < 500:
            assert dock.bounding_box()["y"] == before["y"], "barra fixa imóvel"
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


def test_touch(browser):
    ctx = browser.new_context(
        viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True
    )
    page = ctx.new_page()
    page.goto(BASE + "?app=1", wait_until="domcontentloaded")
    page.locator('.games button[data-game="light"]').wait_for()
    bottom(page)
    before = page.locator(".app-dock").bounding_box()["y"]
    cdp = ctx.new_cdp_session(page)
    cdp.send(
        "Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": 190, "y": 600}]}
    )
    for y in (580, 540, 500):
        cdp.send(
            "Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": 190, "y": y}]}
        )
        pause(page, 20)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    page.wait_for_function(ANIM, timeout=1500)
    assert page.locator(".app-dock").bounding_box()["y"] == before
    assert page.evaluate(BOTTOM) <= 2
    pause(page, 500)
    assert not page.evaluate(ANIM)
    top(page)
    cdp.send(
        "Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": 190, "y": 240}]}
    )
    for y in (260, 310, 355):
        cdp.send(
            "Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": 190, "y": y}]}
        )
        pause(page, 20)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    page.wait_for_function(TOP_ANIM, timeout=1500)
    assert page.locator(".app-dock").bounding_box()["y"] == before
    assert page.evaluate("scrollY") <= 2
    pause(page, 500)
    assert not page.evaluate(TOP_ANIM)
    page.locator('[data-app-tab="config"]').click()
    assert page.locator('[data-app-tab="config"]').get_attribute("aria-current") == "page"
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
    bottom(page)
    wheel(page, 160)
    page.wait_for_function(ANIM, timeout=1500)
    pause(page, 450)
    top(page)
    wheel(page, -160)
    page.wait_for_function(TOP_ANIM, timeout=1500)
    pause(page, 450)
    page.locator('.games button[data-game="light"]').first.click()
    page.locator("#light-first-phase").click()
    page.locator("#light-first-phase-guide").wait_for()
    ctx.close()


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=argv[2] if len(argv) > 2 else None, headless=True, args=["--no-sandbox"]
        )
        for w, h, red, app, manual in (
            (1366, 768, False, False, False),
            (390, 844, False, True, False),
            (320, 568, False, False, False),
            (390, 844, True, True, False),
            (390, 844, False, True, True),
        ):
            test_desktop(browser, w, h, red, app, manual)
            print("OK", w, h, red, app, manual, flush=True)
        test_touch(browser)
        print("OK toque real emulado", flush=True)
        test_offline(browser)
        print("OK PWA offline, bounce e abertura de partida", flush=True)
        browser.close()
