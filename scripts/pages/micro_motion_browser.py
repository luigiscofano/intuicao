"""Microinterações reais: não adiam navegação, respeitam a redução e funcionam offline."""

import os
import sys
from playwright.sync_api import sync_playwright


def motion_active(page, name):
    return page.evaluate(
        "(name)=>document.getAnimations().some(a=>a.animationName===name&&a.playState==='running')",
        name,
    )


def press(page, context, locator, touch, reduced=False):
    locator.scroll_into_view_if_needed()
    box = locator.bounding_box()
    assert box["width"] >= 44 and box["height"] >= 44, box
    x = box["x"] + box["width"] / 2
    y = box["y"] + box["height"] / 2
    if touch:
        client = context.new_cdp_session(page)
        client.send(
            "Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]}
        )
    else:
        page.mouse.move(x, y)
        page.mouse.down()
    page.wait_for_timeout(95)
    scale = locator.evaluate("e=>getComputedStyle(e).scale")
    if reduced:
        assert scale in ("none", "1"), scale
    else:
        assert float(scale) < 1, scale
    if touch:
        client.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        client.detach()
    else:
        page.mouse.up()


def check(browser, root, width, height, app=False, reduced=False):
    mobile = width < 500
    with browser.new_context(
        viewport={"width": width, "height": height},
        has_touch=mobile,
        is_mobile=mobile,
        reduced_motion="reduce" if reduced else "no-preference",
        service_workers="allow" if app else "block",
    ) as context:
        page = context.new_page()
        page.goto(root + ("?app=1" if app else ""), wait_until="networkidle")
        if app:
            page.wait_for_function("navigator.serviceWorker.controller!==null", timeout=120000)
            page.wait_for_function(
                "document.querySelector('#app-offline-status').textContent.includes('preparados')",
                timeout=120000,
            )
            context.set_offline(True)
        page.wait_for_timeout(230)
        if mobile:
            # Arrastar durante um toque cancela só a animação, sem abrir o jogo.
            card = page.locator(".games [data-game=light]")
            card.scroll_into_view_if_needed()
            box = card.bounding_box()
            x = box["x"] + box["width"] / 2
            y = box["y"] + box["height"] / 2
            client = context.new_cdp_session(page)
            client.send(
                "Input.dispatchTouchEvent",
                {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]},
            )
            assert card.get_attribute("data-app-press") is not None
            client.send(
                "Input.dispatchTouchEvent",
                {"type": "touchMove", "touchPoints": [{"x": x, "y": y - 40}]},
            )
            client.send("Input.dispatchTouchEvent", {"type": "touchCancel", "touchPoints": []})
            assert card.get_attribute("data-app-press") is None
            assert card.is_visible() and "game=" not in page.url
            client.detach()
        press(page, context, page.locator("[data-app-tab=profile]"), mobile, reduced)
        assert page.locator("#v8-profile-home").is_visible()
        assert page.locator("[data-app-press]").count() == 0
        if not reduced:
            assert motion_active(page, "app-content-enter")
        else:
            assert not motion_active(page, "app-content-enter")
        # As mudanças rápidas são aplicadas no DOM imediatamente, com foco/URL próprios.
        page.locator("[data-app-tab=mesa]").click()
        assert page.locator("#personal-v5").is_visible()
        page.locator("[data-app-tab=config]").click()
        assert page.locator("#preferences-page").is_visible()
        assert page.locator("#app-offline-panel").is_visible()
        assert page.locator("[data-app-tab=config]").get_attribute("aria-current") == "page"
        motion = page.locator("#motion-reduce")
        if not reduced:
            motion.check()
            assert page.locator("html").get_attribute("data-ui-reduced-motion") == "true"
            press(page, context, page.locator("[data-app-tab=jogos]"), mobile, True)
            assert not motion_active(page, "app-content-enter")
            page.locator("[data-app-tab=config]").click()
            motion.uncheck()
        else:
            assert motion.is_disabled() and motion.is_checked()
        page.locator("[data-app-tab=jogos]").click()
        assert page.locator(".games [data-game=light]").is_visible()
        page.locator(".games [data-game=light]").click()
        screen = page.locator(".level-screen:visible").first
        screen.locator(".v5-band-heading").first.wait_for()
        assert screen.locator(".v5-group-toggle").count() == 6
        band = screen.locator(".v5-group-toggle").last
        band.click()
        assert band.get_attribute("aria-expanded") == "true"
        assert screen.locator(".v5-level-grid:visible").last.is_visible()
        if reduced:
            assert not motion_active(page, "app-detail-enter")
        else:
            assert motion_active(page, "app-detail-enter")
        screen.locator(".v5-level-grid:visible .level-tile").last.click()
        assert page.locator(".approved-play-surface:visible").first.is_visible()
        # Nenhuma animação da nova camada no tabuleiro ou suas peças.
        assert not page.locator(".approved-play-surface:visible").first.evaluate(
            "e=>e.getAnimations({subtree:true}).some(a=>['app-content-enter','app-detail-enter'].includes(a.animationName))"
        )
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        print(f"Microinterações OK: {width}px, app={app}, redução={reduced}", flush=True)


if __name__ == "__main__":
    root = sys.argv[1].rstrip("/") + "/"
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=os.environ.get("CHROME_BIN", "/usr/bin/google-chrome")
        )
        for width, height, app, reduced in [
            (320, 568, False, False),
            (390, 844, False, False),
            (1366, 900, False, False),
            (390, 844, True, False),
            (390, 844, False, True),
        ]:
            check(browser, root, width, height, app, reduced)
        browser.close()
