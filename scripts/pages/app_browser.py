"""Teste da PWA sob o mesmo prefixo usado pelo GitHub Pages."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

def check_emblems(cards, width):
    emblems = cards.evaluate_all(r"""async nodes => Promise.all(nodes.map(async card => {
        const icon=card.querySelector('.game-nav-icon');
        const style=getComputedStyle(icon,'::after');
        const url=style.backgroundImage.match(/^url\("(.+)"\)$/)?.[1];
        const response=url ? await fetch(url) : null;
        const rect=icon.getBoundingClientRect();
        const label=[...card.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());
        const range=document.createRange();range.selectNodeContents(label);
        const text=range.getBoundingClientRect();
        const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
        const controls=[card.nextElementSibling,card.nextElementSibling?.nextElementSibling]
            .filter(el=>el?.classList.contains('game-info-nav')&&el.getClientRects().length);
        return {url, valid:response?.ok && (await response.text()).startsWith('<svg'),
                width:rect.width,height:rect.height,
                overlaps:overlaps(rect,text)||controls.some(el=>overlaps(rect,el.getBoundingClientRect())||
                    overlaps(text,el.getBoundingClientRect())||
                    overlaps(card.querySelector('small:not(.game-card-progress,.v5-card-category)').getBoundingClientRect(),el.getBoundingClientRect()))};
    }))""")
    assert len({icon["url"] for icon in emblems}) == 15
    assert all(icon["valid"] and "/game-emblems-v7/" in icon["url"] for icon in emblems), emblems
    families=cards.evaluate_all("nodes=>nodes.map(n=>({family:n.dataset.v5Family, color:getComputedStyle(n).borderTopColor, height:n.getBoundingClientRect().height}))")
    assert len({v["family"] for v in families}) == 3 and len({v["color"] for v in families}) == 3
    assert len({v["height"] for v in families}) == 1
    assert not any(icon["overlaps"] for icon in emblems), emblems
    assert all(icon["width"] == icon["height"] == (64 if width < 761 else 66) for icon in emblems), emblems

def run(browser, root, output):
    for width, height in [(390, 844), (1366, 768)]:
        with browser.new_context(viewport={"width": width, "height": height},
                                 is_mobile=width < 500, has_touch=width < 500,
                                 service_workers="allow") as context:
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(root + ("?app=1" if width < 500 else ""), wait_until="networkidle")
            cards = page.locator(".games button.has-game-nav-icon")
            assert cards.count() == 15
            assert cards.locator(".game-nav-icon svg").count() == 15
            assert cards.locator("img").count() == 0
            check_emblems(cards, width)
            sizes = cards.evaluate_all("nodes=>nodes.map(n=>[n.offsetWidth,n.offsetHeight])")
            assert all(size == sizes[0] for size in sizes), sizes
            page.evaluate("window.scrollTo(0,0)")
            page.screenshot(path=output / f"catalogo-{width}.png")
            if width < 500:
                page.locator("[data-app-tab=mesa]").click()
                assert "Minha mesa" in page.locator("#category-title").inner_text()
                assert page.locator("[data-app-tab=mesa]").get_attribute("aria-pressed") == "true"
                page.locator("[data-app-tab=jogos]").click()
                page.locator("[data-app-tab=offline]").click()
                assert page.locator("#app-install-page").is_visible()
                assert page.locator("dialog[open]").count() == 0
                page.wait_for_function("navigator.serviceWorker.controller!==null", timeout=120000)
                page.wait_for_function("document.querySelector('#app-offline-status').textContent.includes('preparados')")
                page.screenshot(path=output / "instalacao-offline.png")
                page.locator("#app-install-close").click()
            else:
                assert page.locator(".app-dock").is_visible()
                assert page.locator(".games [data-info-game=light]").is_visible()
            page.locator(".games [data-game=light]").click()
            page.locator("#light-first-phase").click()
            page.locator("#scene").wait_for()
            page.locator(".quick-rules-v2:visible").wait_for()
            assert page.locator(".app-dock").is_hidden()
            assert page.locator(".approved-game-title").filter(has_text="Reflexos").is_visible()
            board_box = page.locator(".approved-play-surface:visible").bounding_box()
            panel_box = page.locator(".approved-action-panel:visible").bounding_box()
            if width < 900:
                assert panel_box["y"] >= board_box["y"] + board_box["height"] - 1
            else:
                assert panel_box["x"] >= board_box["x"] + board_box["width"] - 1
            page.evaluate("window.scrollTo(0,0)")
            page.screenshot(path=output / f"partida-{width}.png")
            if width < 500:
                page.evaluate("localStorage.setItem('app-v2-smoke','ok')")
                context.set_offline(True)
                page.goto(root + "?app=1", wait_until="networkidle")
                assert cards.count() == 15
                check_emblems(cards, width)
                assert page.evaluate("localStorage.getItem('app-v2-smoke')") == "ok"
                page.locator(".games [data-game=cut]").click()
                assert page.locator("#selection-title").is_visible()
                page.goto(root + "pulso/", wait_until="networkidle")
                assert cards.count() == 15
            assert not errors, errors
    print("PWA: 15 jogos e emblemas V7 conferidos; navegação real, cache offline, rotas e desktop/mobile conferidos.")

if __name__ == "__main__":
    output = Path(sys.argv[2])
    output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get("CHROME_BIN", "/usr/bin/google-chrome"))
        run(browser, sys.argv[1], output)
        browser.close()
