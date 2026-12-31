"""Teste da PWA sob o mesmo prefixo usado pelo GitHub Pages."""

import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright


def check_emblems(cards, width):
    emblems = cards.evaluate_all(
        r"""async nodes => Promise.all(nodes.map(async card => {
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
                    overlaps(card.querySelector('small:not(.game-card-progress)').getBoundingClientRect(),el.getBoundingClientRect()))};
    }))"""
    )
    assert len({icon["url"] for icon in emblems}) == 15
    assert all(icon["valid"] and "/game-emblems-v7/" in icon["url"] for icon in emblems), emblems
    families = cards.evaluate_all(
        "nodes=>nodes.map(n=>({family:n.dataset.v5Family, color:getComputedStyle(n).borderTopColor, height:n.getBoundingClientRect().height}))"
    )
    assert len({v["family"] for v in families}) == 3 and len({v["color"] for v in families}) == 3
    assert len({v["height"] for v in families}) == 1
    assert not any(icon["overlaps"] for icon in emblems), emblems
    assert all(
        icon["width"] == icon["height"] == (64 if width < 761 else 66) for icon in emblems
    ), emblems


def check_header(page, output, width):
    header = page.locator("body > header")
    logo = header.locator(".brand-image")

    def geometry():
        return header.evaluate(
            """el=>{
          const s=getComputedStyle(el), logo=el.querySelector('.brand-image');
          const l=getComputedStyle(logo);
          const b=el.getBoundingClientRect(),mark=logo.getBoundingClientRect();
          return {background:s.backgroundColor,image:s.backgroundImage,shadow:s.boxShadow,filter:s.filter,
                  backdrop:s.backdropFilter,position:s.position,border:s.borderTopStyle,
                  borderWidth:parseFloat(s.borderTopWidth),logoTransform:l.transform,
                  logoFilter:l.filter,logoOpacity:l.opacity,
                  headerTop:b.top,logoWithin:mark.top>=b.top && mark.bottom<=b.bottom,
                  rootColor:getComputedStyle(document.documentElement).backgroundColor,
                  logoLoaded:logo.complete&&logo.naturalWidth===1800};}"""
        )

    page.evaluate("window.scrollTo(0,0)")
    page.evaluate("()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
    g = geometry()
    assert g["background"] == "rgb(255, 253, 245)" and g["image"] == "none", g
    assert g["shadow"] == g["filter"] == g["backdrop"] == "none", g
    assert g["position"] == "relative" and g["border"] == "solid" and g["borderWidth"] >= 4, g
    assert (
        g["logoTransform"] == g["logoFilter"] == "none"
        and g["logoOpacity"] == "1"
        and g["logoWithin"]
        and g["logoLoaded"]
    ), g
    if width < 500:
        assert g["rootColor"] == g["background"], g
    page.screenshot(path=output / f"topo-nitido-{width}.png")
    page.evaluate("window.scrollBy(0,240)")
    page.wait_for_function("scrollY>=170")
    assert geometry()["headerTop"] < g["headerTop"] - 100
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_function("scrollY===0")
    assert geometry() == g


def check_groups(page, cards):
    headings = page.locator(".games > .game-section-title:visible")
    assert headings.count() == 3
    assert cards.locator(".v5-card-category").count() == 0
    assert [headings.nth(i).locator(".opening-category-count").inner_text() for i in range(3)] == [
        "2 jogos",
        "6 jogos",
        "7 jogos",
    ]
    layout = page.locator(
        ".games > :is(.game-section-title, button.has-game-nav-icon):visible"
    ).evaluate_all(
        """nodes=>nodes.map(n=>({title:n.id,family:n.dataset.v5Family,top:n.getBoundingClientRect().top,bottom:n.getBoundingClientRect().bottom,color:getComputedStyle(n).color}))"""
    )
    assert len(layout) == 18
    groups = [(0, 3, "intuicao"), (3, 10, "logica"), (10, 18, "versus")]
    assert len({layout[start]["color"] for start, _, _ in groups}) == 3
    for start, end, family in groups:
        assert layout[start]["title"] == "games-" + family
        assert all(
            n["family"] == family and n["top"] >= layout[start]["bottom"]
            for n in layout[start + 1 : end]
        )
        if end < len(layout):
            assert max(n["bottom"] for n in layout[start + 1 : end]) <= layout[end]["top"]
    sizes = cards.evaluate_all("nodes=>nodes.map(n=>[n.offsetWidth,n.offsetHeight])")
    assert all(size == sizes[0] for size in sizes), sizes
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def check_legacy_categories(page, cards, root, app):
    assert page.locator("#library-controls").is_hidden()
    assert page.locator("#categories [data-category]:visible").count() == 0
    assert page.locator("#categories [data-category]").count() == 1
    for group in ("intuicao", "logica", "versus", "invalid"):
        url = root + ("?app=1&" if app else "?") + "category=" + group
        page.goto(url, wait_until="domcontentloaded")
        page.locator(".games > button.has-game-nav-icon:visible").last.wait_for()
        assert "category=" not in page.url
        check_groups(page, cards)
    mascot = page.locator(".library-heading-row #catalog-mascots-open")
    assert mascot.is_visible()
    mascot.focus()
    mascot.press("Enter")
    assert page.locator("#mascots-dialog[open] .mascots-grid li").count() == 15
    page.locator("#mascots-dialog header [data-mascots-close]").click()
    assert mascot.evaluate("el=>document.activeElement===el")


def run(browser, root, output):
    for width, height in [(390, 844), (1366, 768)]:
        with browser.new_context(
            viewport={"width": width, "height": height},
            is_mobile=width < 500,
            has_touch=width < 500,
            service_workers="allow",
        ) as context:
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(root + ("?app=1" if width < 500 else ""), wait_until="networkidle")
            cards = page.locator(".games button.has-game-nav-icon")
            assert cards.count() == 15
            assert cards.locator(".game-nav-icon svg").count() == 15
            assert cards.locator("img").count() == 0
            check_emblems(cards, width)
            check_groups(page, cards)
            check_legacy_categories(page, cards, root, width < 500)
            check_header(page, output, width)
            sizes = cards.evaluate_all("nodes=>nodes.map(n=>[n.offsetWidth,n.offsetHeight])")
            assert all(size == sizes[0] for size in sizes), sizes
            page.evaluate("window.scrollTo(0,0)")
            page.screenshot(path=output / f"catalogo-{width}.png")
            if width < 500:
                page.locator("[data-app-tab=mesa]").click()
                assert "Minha mesa" in page.locator("#category-title").inner_text()
                assert page.locator("[data-app-tab=mesa]").get_attribute("aria-pressed") == "true"
                page.locator("[data-app-tab=jogos]").click()
                page.locator("[data-app-tab=config]").click()
                assert page.locator("#preferences-page").is_visible()
                assert page.locator("#app-offline-panel").is_visible()
                assert page.locator("#app-install-text").is_hidden()
                assert page.locator("[data-app-tab=offline],#app-install-page").count() == 0
                assert page.locator("dialog[open]").count() == 0
                page.wait_for_function("navigator.serviceWorker.controller!==null", timeout=120000)
                page.wait_for_function(
                    "document.querySelector('#app-offline-status').textContent.includes('preparados')"
                )
                page.screenshot(path=output / "instalacao-offline.png")
                page.locator("[data-app-tab=jogos]").click()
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
                check_groups(page, cards)
                check_legacy_categories(page, cards, root, width < 500)
                assert page.evaluate("localStorage.getItem('app-v2-smoke')") == "ok"
                page.locator(".games [data-game=cut]").click()
                assert page.locator("#selection-title").is_visible()
                page.goto(root + "pulso/", wait_until="networkidle")
                assert cards.count() == 15
            assert not errors, errors
    print(
        "PWA: 15 jogos e emblemas V7 conferidos; navegação real, cache offline, rotas e desktop/mobile conferidos."
    )


if __name__ == "__main__":
    output = Path(sys.argv[2])
    output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.environ.get("CHROME_BIN", "/usr/bin/google-chrome")
        )
        run(browser, sys.argv[1], output)
        browser.close()
