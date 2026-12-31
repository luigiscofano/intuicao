"""Fluxos V5 com perfil sintético, seleção de fases real e controles existentes."""

import os
import sys
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

CAMPAIGNS = ["light", "cut", "pacto", "sintonia", "repasse", "foz", "refugio", "renovo"]
DUELS = ["desvio", "broto", "cerco", "mosaico", "quinhao", "estalo", "acorde"]


def check_difficulty_bands(screen):
    bands = screen.locator(".v5-level-band")
    for button in screen.locator(".v5-group-toggle[aria-expanded=true]").all():
        button.click()
    assert bands.count() == 6
    records = bands.evaluate_all(
        """
      nodes=>nodes.map(n=>{
        const rect=n.getBoundingClientRect(), heading=n.querySelector('.v5-band-heading'),
              hr=heading.getBoundingClientRect();
        const box=selector=>{
          const b=heading.querySelector(selector).getBoundingClientRect();
          return [Math.round(b.left-rect.left),Math.round(b.top-rect.top),Math.round(b.width),Math.round(b.height)]
        };
        return {name:heading.querySelector('.v5-band-name').textContent,
          range:heading.querySelector('.v5-band-range').textContent,
          tier:heading.dataset.difficultyTier,
          card:[rect.width,rect.height],heading:[hr.width,hr.height],
          title:box('.v5-band-name'),interval:box('.v5-band-range'),button:box('.v5-group-toggle')};
      })"""
    )
    assert [r["name"] for r in records] == [
        "Básico",
        "Aprendiz",
        "Intermediário",
        "Avançado",
        "Mestre",
        "Modo Sábio",
    ], records
    assert [r["range"] for r in records] == [
        "Fases 1–15",
        "Fases 16–30",
        "Fases 31–45",
        "Fases 46–60",
        "Fases 61–75",
        "Fases 76–80",
    ], records
    assert [r["tier"] for r in records] == [str(i) for i in range(6)], records
    for r in records:
        assert all(
            r[key] == records[0][key] for key in ["card", "heading", "interval", "button"]
        ), records
        assert r["title"][0] == records[0]["title"][0] and r["button"][3] >= 44, records
    # Expandir não desloca o cabeçalho dentro da moldura; somente a grade cresce.
    header = screen.locator(".v5-band-heading").nth(2)
    before = header.bounding_box()
    header.locator("button").click()
    assert header.bounding_box()["height"] == before["height"]
    assert bands.nth(2).bounding_box()["height"] > records[2]["card"][1]
    header.locator("button").click()


def test_selection(page, root, app=False, output=None):
    for game in CAMPAIGNS + DUELS:
        page.goto(root + "?game=" + game + ("&app=1" if app else ""), wait_until="networkidle")
        screen = page.locator(".level-screen:visible").first
        if game in CAMPAIGNS:
            screen.locator(".v5-campaign-overview").wait_for()
            tiles = screen.locator(".level-tile,.logic-level")
            assert tiles.count() == 80, (game, tiles.count())
            check_difficulty_bands(screen)
            if output and game == "light":
                band = screen.locator(".v5-level-band").first
                band.evaluate("el=>el.scrollIntoView({block:'start',behavior:'instant'})")
                page.screenshot(path=output / "faixas.png")
            assert screen.locator(".v5-next-phase").inner_text().startswith("Jogar fase 1")
            screen.locator(".v5-rule-header").click()
            assert screen.locator(".v5-rule-content").is_visible()
            screen.locator(".v5-rule-header").click()
            assert (
                screen.locator(
                    ".v8-phase-direct,.v8-difficulty-disclosure,.v5-direct-form,.v5-difficulty-filters"
                ).count()
                == 0
            )
            screen.locator(".v5-expand-all").click()
            page.wait_for_function(
                "Array.from(document.querySelectorAll('.level-screen:not([hidden]) .v5-level-grid button')).filter(n => n.getClientRects().length).length===80"
            )
            screen.locator(".v5-expand-all").click()
            assert screen.locator(".v5-level-grid:visible").count() == 0
            screen.locator(".v5-group-toggle").last.click()
            assert screen.locator(".v5-level-grid:visible").count() == 1
            tiles.last.click()
            assert not screen.is_visible(), game
        else:
            guide = screen.locator(".v5-duel-guide")
            guide.wait_for(state="attached")
            setup = screen.locator(".v5-duel-setup")
            shortcut = guide.locator(".v5-setup-shortcut")
            assert setup.count() >= 1
            # O guia redundante só some quando o início nativo já está disponível.
            compact = screen.evaluate("el=>el.classList.contains('v10-game-entry')")
            mobile = (
                page.evaluate("matchMedia('(max-width:760px)').matches")
                and page.locator('link[href="mobile-duel-start.css"]').count() > 0
            )
            if guide.is_hidden():
                assert (compact or mobile) and shortcut.get_attribute("hidden") is not None
            if shortcut.is_visible():
                shortcut.click()
                assert setup.is_visible()
                assert screen.locator(".v5-start-duel:visible").count() >= 1
            else:
                assert screen.locator(".v5-start-duel:visible").count() >= 1
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), game
        print("Seleção V5:", game, flush=True)


def test_profile(page, root, output):
    page.goto(root, wait_until="networkidle")
    page.locator("[data-app-tab=profile]").click()
    page.locator("[data-p-edit]").click()
    page.locator("#v5-atelier:visible").wait_for()
    assert page.locator("dialog[open]").count() == 0
    page.locator("#v5-atelier input[name=name]").fill("Exploradora")
    page.locator("#v5-atelier select[name=title]").select_option("Inventor")
    page.locator("#v5-atelier label:has(input[name=color][value=lago])").click()
    page.locator("#v5-atelier label:has(input[name=mascot])").nth(2).click()
    page.locator("#v5-atelier [type=submit]").click()
    page.locator("#v8-profile-home:visible").wait_for()
    page.reload(wait_until="networkidle")
    profile = page.evaluate("JSON.parse(localStorage.getItem('intuicao.profile.local.v1'))")
    assert profile == {
        "name": "Exploradora",
        "mascot": "bemtevi",
        "color": "lago",
        "title": "Inventor",
    }, profile
    page.locator("[data-p-edit]").click()
    page.locator("#v5-atelier details summary").click()
    with page.expect_download() as dl:
        page.locator("[data-p-export]").click()
    exported = json.loads(dl.value.path().read_text())
    assert exported["profile"] == profile
    page.locator("[data-p-import]").set_input_files(str(dl.value.path()))
    page.wait_for_function(
        "document.querySelector('[data-p-status]').textContent.includes('Perfil carregado')"
    )
    page.screenshot(path=output / "perfil.png")
    page.locator("#v5-atelier header button").click()
    page.locator("#v8-profile-home:visible").wait_for()
    page.locator("[data-app-tab=mesa]").click()
    page.locator("[data-p-share-short]").click()
    link = page.locator("[data-p-url]").input_value()
    assert "game=light" in link and "Exploradora" not in link
    page.locator("#v5-share header button").click()
    page.goto(root, wait_until="networkidle")
    page.locator("#catalog-mascots-open").click()
    page.locator("#mascots-dialog[open]").wait_for()
    page.locator("#mascots-dialog [data-fauna]").first.click()
    page.locator("#fauna-dialog[open]").wait_for()
    page.locator('#fauna-dialog img[src$="fauna-green-original.png"]').first.wait_for()
    mask = page.locator('#fauna-dialog img[src$="fauna-green-original.png"]').first.evaluate(
        "el=>getComputedStyle(el).maskImage"
    )
    assert "fauna-masks-v5/front.svg" in mask, mask
    page.screenshot(path=output / "fauna.png")


if __name__ == "__main__":
    root = sys.argv[1]
    out = Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.environ.get("CHROME_BIN", "/usr/bin/google-chrome")
        )
        for w, h, app in [
            (320, 568, False),
            (390, 844, False),
            (1366, 768, False),
            (390, 844, True),
        ]:
            with browser.new_context(
                viewport={"width": w, "height": h},
                has_touch=w < 500,
                is_mobile=w < 500,
                service_workers="allow" if app else "block",
                accept_downloads=True,
            ) as context:
                page = context.new_page()
                errors = []
                page.on("pageerror", lambda e: errors.append(str(e)))
                tag = f'{w}-{"app" if app else "web"}'
                target = out / tag
                target.mkdir(exist_ok=True)
                if app:
                    page.goto(root + "?app=1", wait_until="domcontentloaded")
                    page.wait_for_function(
                        "navigator.serviceWorker.controller!==null", timeout=120000
                    )
                    context.set_offline(True)
                test_selection(page, root, app, target)
                if not app and w in (390, 1366):
                    separate = browser.new_context(
                        viewport={"width": w, "height": h},
                        has_touch=w < 500,
                        is_mobile=w < 500,
                        service_workers="block",
                        accept_downloads=True,
                    )
                    try:
                        test_profile(separate.new_page(), root, target)
                    finally:
                        separate.close()
                assert not errors, errors
                print(
                    "V5 campanhas, duelos e perfil OK:",
                    tag,
                    "(sem rede)" if app else "",
                    flush=True,
                )
        browser.close()
