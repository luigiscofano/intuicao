"""Valida aba Perfil independente, histórico, criação/edição e dados locais."""

import json
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from main_nav_browser import center, swipe

PROFILES = [(320, 568, False), (390, 844, False), (1366, 900, False), (390, 844, True)]
KEY = "intuicao.profile.local.v1"


def route(page, name):
    page.wait_for_function("(name)=>document.body.dataset.mainPage===name", arg=name)
    assert page.locator(f"[data-app-tab={name}][aria-current=page]").count() == 1


def home(page):
    route(page, "profile")
    page.locator("#v8-profile-home:visible").wait_for()
    assert page.locator("#v5-atelier").is_hidden() and page.locator("dialog[open]").count() == 0
    assert page.locator("#main>.games").is_hidden()
    assert "screen=profile" in page.url and "mesa=" not in page.url and "edit=1" not in page.url
    return page.locator("#v8-profile-home")


def editor(page):
    route(page, "profile")
    page.locator("#v5-atelier:visible").wait_for()
    assert page.locator("#v5-atelier").evaluate("(node)=>node.tagName") == "SECTION"
    assert page.locator("dialog[open]").count() == 0 and page.locator("#main>.games").is_hidden()
    assert page.locator("#v8-profile-home").is_hidden()
    assert "screen=profile" in page.url and "edit=1" in page.url and "mesa=" not in page.url
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    return page.locator("#v5-atelier")


def saved(page):
    return page.evaluate("(key)=>JSON.parse(localStorage.getItem(key))", KEY)


def dock_layout(page):
    dock = page.locator(".app-dock")
    assert dock.locator("button").count() == 5
    assert dock.locator("button[aria-current=page]").count() == 1
    assert dock.locator("button span").all_inner_texts() == [
        "Jogos",
        "Minha mesa",
        "Progresso",
        "Perfil",
        "Ajustes",
    ]
    rects = dock.locator("button").evaluate_all(
        "nodes=>nodes.map(x=>({x:x.offsetLeft,width:x.offsetWidth,label:x.querySelector('span').scrollWidth}))"
    )
    assert all(r["label"] <= r["width"] and r["width"] >= 44 for r in rects), rects
    assert all(a["x"] + a["width"] <= b["x"] for a, b in zip(rects, rects[1:])), rects


def run(browser, base, output):
    references = []
    for w, h, app in PROFILES:
        tag = f'{w}-{"app" if app else "web"}'
        with browser.new_context(
            viewport={"width": w, "height": h},
            has_touch=w < 500,
            is_mobile=w < 500,
            reduced_motion="reduce",
            service_workers="allow" if app else "block",
            accept_downloads=True,
        ) as context:
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(base + ("?app=1" if app else ""), wait_until="domcontentloaded")
            route(page, "jogos")
            dock_layout(page)
            page.locator("[data-app-tab=mesa]").click()
            route(page, "mesa")
            assert (
                page.locator("#personal-v5:visible").count() == 1
                and page.locator("#personal-v5 [data-p-edit]").count() == 0
            )
            page.locator("[data-library-filter=recent]").click()
            page.evaluate("localStorage.setItem('qa-profile-separate-save','preservado')")
            page.locator("[data-app-tab=profile]").click()
            card = home(page)
            assert card.locator("[data-p-edit]").inner_text() == "Criar meu perfil"
            page.screenshot(path=output / f"{tag}-perfil-inicial.png", animations="disabled")
            card.locator("[data-p-edit]").click()
            edit = editor(page)
            assert edit.locator("#v5-atelier-title").inner_text() == "Criar meu perfil"
            page.screenshot(path=output / f"{tag}-criar.png", full_page=True, animations="disabled")
            edit.locator("input[name=name]").fill("Não salvar")
            assert saved(page) is None
            edit.get_by_role("button", name="Cancelar").click()
            home(page)
            assert saved(page) is None
            page.go_forward()
            edit = editor(page)
            assert edit.locator("input[name=name]").input_value() == ""
            page.go_back()
            card = home(page)
            card.locator("[data-p-edit]").click()
            edit = editor(page)
            edit.locator("input[name=name]").fill("Exploradora")
            edit.locator("select[name=title]").select_option("Inventor")
            edit.locator("label:has(input[name=color][value=lago])").click()
            edit.locator("label:has(input[name=mascot][value=bemtevi])").click()
            assert edit.locator("[data-p-name]").inner_text() == "Exploradora"
            edit.get_by_role("button", name="Salvar perfil").click()
            card = home(page)
            expected = {
                "name": "Exploradora",
                "mascot": "bemtevi",
                "color": "lago",
                "title": "Inventor",
            }
            assert (
                saved(page) == expected
                and card.locator("[data-p-name]").inner_text() == "Exploradora"
            )
            page.reload(wait_until="domcontentloaded")
            card = home(page)
            dock_layout(page)
            assert card.locator("[data-p-edit]").inner_text() == "Editar meu perfil"
            page.screenshot(path=output / f"{tag}-perfil-salvo.png", animations="disabled")
            card.locator("[data-p-edit]").click()
            edit = editor(page)
            assert edit.locator("#v5-atelier-title").inner_text() == "Editar meu perfil"
            assert edit.locator("input[name=name]").input_value() == "Exploradora"
            page.screenshot(
                path=output / f"{tag}-editar.png", full_page=True, animations="disabled"
            )
            edit.locator("input[name=name]").fill("Rascunho")
            if w < 500:
                cdp = context.new_cdp_session(page)
                x, y = center(page, ".v8-profile-header p:not(.v5-eyebrow)")
                swipe(page, cdp, x, y, -105)
                route(page, "config")
                page.go_back()
                edit = editor(page)
                assert edit.locator("input[name=name]").input_value() == "Exploradora"
            else:
                page.locator("[data-app-tab=config]").click()
                route(page, "config")
                page.go_back()
                edit = editor(page)
                assert edit.locator("input[name=name]").input_value() == "Exploradora"
            edit.get_by_role("button", name="Voltar ao Perfil").click()
            card = home(page)
            assert saved(page) == expected
            page.locator("[data-app-tab=mesa]").click()
            route(page, "mesa")
            assert "mesa=recent" in page.url
            assert (
                page.locator("#v8-profile-home").is_hidden()
                and page.locator("#personal-v5").is_visible()
            )
            assert page.evaluate("localStorage.getItem('qa-profile-separate-save')") == "preservado"
            if app:
                page.wait_for_function("navigator.serviceWorker.controller!==null", timeout=120000)
                context.set_offline(True)
            direct = base + ("?app=1&screen=profile&edit=1" if app else "?screen=profile&edit=1")
            page.goto(direct, wait_until="domcontentloaded")
            edit = editor(page)
            edit.locator("input[name=name]").fill("Nova exploradora")
            edit.get_by_role("button", name="Salvar perfil").click()
            card = home(page)
            assert saved(page) == {**expected, "name": "Nova exploradora"}
            card.locator("[data-p-edit]").click()
            edit = editor(page)
            edit.locator("details summary").click()
            with page.expect_download() as dl:
                edit.locator("[data-p-export]").click()
            exported = json.loads(dl.value.path().read_text())
            assert exported["profile"] == saved(page)
            edit.locator("[data-p-import]").set_input_files(str(dl.value.path()))
            edit.locator("[data-p-status]").filter(has_text="Perfil carregado").wait_for()
            edit.get_by_role("button", name="Cancelar").click()
            home(page)
            assert saved(page) == {**expected, "name": "Nova exploradora"}
            if app:
                context.set_offline(False)
            assert page.evaluate("localStorage.getItem('qa-profile-separate-save')") == "preservado"
            assert not errors, errors
            references.append({"profile": tag, "result": "ok"})
            print("Perfil independente:", tag, "OK", flush=True)
    (output / "resultados.json").write_text(json.dumps(references, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    output = Path(sys.argv[2])
    output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=os.environ.get("CHROME_BIN", "/usr/bin/google-chrome")
        )
        run(browser, sys.argv[1].rstrip("/") + "/", output)
        browser.close()
