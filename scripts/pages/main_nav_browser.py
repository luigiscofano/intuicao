"""Verifica páginas e gestos físicos emulados, sem tocar dados reais."""

import os
import sys
from pathlib import Path
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright


def active(page, tab):
    page.wait_for_function("(tab)=>document.body.dataset.mainPage===tab", arg=tab)
    assert page.locator(f"[data-app-tab={tab}][aria-current=page]").count() == 1
    page.wait_for_function(
        "()=>{const a=document.querySelector('.app-dock [aria-current=page]');const b=document.querySelector('.app-dock button:not([aria-current])');return a&&b&&getComputedStyle(a).backgroundColor!==getComputedStyle(b).backgroundColor}"
    )


def swipe(page, cdp, x, y, dx, dy=0, cancel=False):
    cdp.send(
        "Input.dispatchTouchEvent",
        {"type": "touchStart", "touchPoints": [{"x": x, "y": y, "id": 1}]},
    )
    for i in range(1, 9):
        cdp.send(
            "Input.dispatchTouchEvent",
            {
                "type": "touchMove",
                "touchPoints": [{"x": x + dx * i / 8, "y": y + dy * i / 8, "id": 1}],
            },
        )
    cdp.send(
        "Input.dispatchTouchEvent",
        {"type": "touchCancel" if cancel else "touchEnd", "touchPoints": []},
    )


def center(page, selector):
    target = page.locator(selector).first
    target.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
    page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
    box = target.bounding_box()
    assert box
    return box["x"] + box["width"] / 2, box["y"] + box["height"] / 2


def run(browser, base, out):
    out.mkdir(parents=True, exist_ok=True)
    for width, height, mobile, app in [
        (320, 568, True, False),
        (1366, 900, False, False),
        (390, 844, True, False),
        (390, 844, True, True),
    ]:
        with browser.new_context(
            viewport={"width": width, "height": height},
            has_touch=mobile,
            is_mobile=mobile,
            device_scale_factor=1,
        ) as c:
            page = c.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(base + ("?app=1" if app else ""), wait_until="networkidle")
            active(page, "jogos")
            assert page.locator(".app-dock").is_visible()
            assert page.get_by_role("button", name="Minha mesa", exact=True).count() == 1
            # Todos os destinos são páginas, não diálogos.
            page.locator("[data-app-tab=mesa]").click()
            active(page, "mesa")
            assert page.locator("#personal-v5").is_visible()
            assert page.locator("#personal-v5 [data-p-edit]").count() == 0
            page.locator("[data-app-tab=profile]").click()
            active(page, "profile")
            assert (
                page.locator("#v8-profile-home").is_visible()
                and page.locator("#v5-atelier").is_hidden()
            )
            assert page.locator(".app-dock button").count() == 5
            assert page.locator("[data-app-tab=offline],#app-install-page").count() == 0
            page.screenshot(path=out / f"perfil-{width}-{app}.png")
            page.locator("[data-app-tab=config]").click()
            active(page, "config")
            assert (
                page.locator("#preferences-page").is_visible()
                and page.locator("dialog[open]").count() == 0
            )
            assert page.locator("#main>.games").is_hidden()
            assert (
                page.locator("#motion-reduce").count() == 1
                and page.locator("#shot-audio").count() == 1
            )
            assert page.locator("#app-offline-panel").is_visible()
            assert page.locator("#app-install-text").is_hidden() == app
            page.screenshot(path=out / f"ajustes-{width}-{app}.png")
            page.locator("#app-offline-panel").scroll_into_view_if_needed()
            page.screenshot(path=out / f"offline-{width}-{app}.png")
            page.evaluate("window.scrollTo(0,0)")
            page.locator("[data-interface-size=large]").click()
            assert page.evaluate("document.documentElement.dataset.interfaceSize") == "large"
            page.reload()
            active(page, "config")
            assert page.evaluate("document.documentElement.dataset.interfaceSize") == "large"
            page.locator("button[data-interface-size=standard]").click()
            page.go_back()
            active(page, "profile")
            page.go_forward()
            active(page, "config")
            if mobile:
                cdp = c.new_cdp_session(page)
                x, y = center(page, "#preferences-title")
                # O título é curto; use também a faixa de texto introdutória.
                x, y = center(page, ".preferences-intro")
                swipe(page, cdp, x, y, 105)
                active(page, "profile")
                x, y = center(page, "#v8-profile-home .v8-profile-intro")
                swipe(page, cdp, x, y, 105)
                active(page, "progress")
                x, y = center(page, "#progress-page .journey-intro")
                swipe(page, cdp, x, y, 105)
                active(page, "mesa")
                x, y = center(page, "#personal-v5 .v5-share-card h2")
                swipe(page, cdp, x, y, 105)
                active(page, "jogos")
                # O próprio cartão deve aceitar o gesto sem abrir acidentalmente o jogo.
                x, y = center(page, "[data-v5-family] ")
                swipe(page, cdp, x + 35, y, -100)
                active(page, "mesa")
                x, y = center(page, "#personal-v5 .v5-share-card h2")
                swipe(page, cdp, x, y, -105)
                active(page, "progress")
                x, y = center(page, "#progress-page .journey-intro")
                swipe(page, cdp, x, y, -105)
                active(page, "profile")
                x, y = center(page, "#v8-profile-home .v8-profile-intro")
                swipe(page, cdp, x, y, -105)
                active(page, "config")
                # Gesto vertical, curto, cancelado, sobre controle ou borda não muda página.
                x, y = center(page, ".preferences-intro")
                for params in [
                    (x, y, 50, 0, False),
                    (x, y, 0, 100, False),
                    (x, y, 100, 0, True),
                    (8, y, 110, 0, False),
                ]:
                    swipe(page, cdp, *params)
                    active(page, "config")
                # Uma região com rolagem horizontal é reservada ao próprio conteúdo.
                page.evaluate(
                    """()=>{const row=document.createElement('div');row.id='swipe-test-scroll';row.style.cssText='width:180px;height:45px;overflow-x:auto;';const inner=document.createElement('div');inner.style.width='500px';inner.textContent='conteúdo de teste';row.append(inner);document.querySelector('.preferences-intro').after(row)}"""
                )
                x, y = center(page, "#swipe-test-scroll")
                swipe(page, cdp, x, y, -100)
                active(page, "config")
                page.wait_for_function("document.querySelector('#swipe-test-scroll').scrollLeft>0")
                page.locator("#swipe-test-scroll").evaluate("el=>el.remove()")
                page.locator("button[data-interface-size=standard]").scroll_into_view_if_needed()
                x, y = center(page, "button[data-interface-size=standard]")
                swipe(page, cdp, x, y, 100)
                active(page, "config")
            page.locator("[data-app-tab=jogos]").click()
            active(page, "jogos")
            page.locator("[data-game=light]").click()
            page.locator("#light-first-phase").click()
            page.locator("#scene").wait_for()
            assert page.locator(".app-dock").is_hidden()
            previous = page.locator("#scene").element_handle()
            url = page.url
            if mobile:
                x, y = center(page, "#scene")
                swipe(page, cdp, x, y, -100)
                assert page.url == url and page.locator(".app-dock").is_hidden()
            page.locator("#preferences-open").click()
            assert page.locator("#preferences-dialog[open]").is_visible()
            assert page.locator("#motion-reduce").count() == 1
            page.locator("[data-preferences-close]").click()
            assert page.locator("#scene").evaluate("(node,before)=>node===before", previous)
            assert page.url == url
            if app:
                page.wait_for_function("navigator.serviceWorker.controller!==null", timeout=120000)
                c.set_offline(True)
                page.goto(base + "?app=1&screen=settings")
                active(page, "config")
                assert page.locator("#preferences-page").is_visible()
                assert page.locator("#app-offline-panel").is_visible()
                x, y = center(page, ".preferences-intro")
                swipe(page, cdp, x, y, 105)
                active(page, "profile")
                x, y = center(page, "#v8-profile-home .v8-profile-intro")
                swipe(page, cdp, x, y, -105)
                active(page, "config")
            # Links antigos, inclusive sem conexão, são substituídos sem uma página obsoleta.
            for legacy in ("app", "offline"):
                prefix = "?app=1&" if app else "?"
                page.goto(base + prefix + "screen=" + legacy, wait_until="domcontentloaded")
                active(page, "config")
                assert (
                    "screen=settings" in page.url
                    and page.locator("#app-offline-panel").is_visible()
                )
                assert page.locator("#app-install-page,[data-app-tab=offline]").count() == 0
            assert not errors, errors
            print("PASS navegação", width, "PWA offline" if app else "web", flush=True)


if __name__ == "__main__":
    with sync_playwright() as pw:
        b = pw.chromium.launch(
            executable_path=os.environ.get("CHROME_BIN", "/usr/bin/google-chrome")
        )
        run(b, sys.argv[1], Path(sys.argv[2]))
