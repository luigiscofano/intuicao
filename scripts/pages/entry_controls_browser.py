"""Confere os pictogramas clássicos e o início prioritário dos sete duelos."""

from pathlib import Path
from sys import argv
from playwright.sync_api import sync_playwright
import json, os

BASE = argv[1].rstrip("/") + "/"
OUT = Path(argv[2])
OUT.mkdir(exist_ok=True)
IDS = [
    "light",
    "cut",
    "pacto",
    "sintonia",
    "repasse",
    "foz",
    "refugio",
    "renovo",
    "desvio",
    "broto",
    "cerco",
    "mosaico",
    "quinhao",
    "estalo",
    "acorde",
]
DUELS = {
    "desvio": ("#c-start-duel", "#c-board", "#c-duel-mode"),
    "broto": ("#b-start", "#b-board", "#b-mode"),
    "cerco": ("#ce-start", "#ce-board", "#ce-mode"),
    **{
        g: ("#nv-start", "#nv-board", "#nv-mode")
        for g in ["mosaico", "quinhao", "estalo", "acorde"]
    },
}
checks = []


def verify_icon(page, g, w, key):
    row = page.locator(".v11-classic-entry-heading:visible").first
    row.wait_for()
    svg = row.locator(".v11-classic-entry-mark")
    assert svg.count() == 1, (g, key)
    assert svg.get_attribute("data-icon-game") == g
    actual = svg.evaluate("(e)=>e.innerHTML")
    expect = page.evaluate(
        'async id=>{let svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.innerHTML=(await import("./game-nav-icons.mjs")).GAME_NAV_ICONS[id];return svg.innerHTML}',
        g,
    )
    assert actual == expect, (g, "arte divergente")
    title = row.locator("h2")
    r = svg.bounding_box()
    t = title.bounding_box()
    assert r["x"] + r["width"] <= t["x"] + 1, (g, key, "posição")
    assert title.evaluate("(e)=>e.scrollWidth<=e.clientWidth+1")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    if key == "mobile":
        row.screenshot(path=str(OUT / f"{g}-classic.png"), animations="disabled")


def verify_start(page, start, mode, g):
    btn = page.locator(start)
    btn.wait_for(state="visible")
    page.wait_for_function(
        '(s)=>document.querySelector(s)?.classList.contains("mobile-duel-start")', arg=start
    )
    assert btn.count() == 1
    assert btn.evaluate(
        '(b)=>{const p=b.parentElement;return p.id==="ce-customize"?p.querySelector(":scope>summary").nextElementSibling===b:p.matches("[data-selection-section=setup]")&&p.firstElementChild===b}'
    ), g
    assert btn.evaluate("(b)=>b.getBoundingClientRect().height>=44")
    target = page.locator(mode)
    if target.count():
        assert btn.bounding_box()["y"] < target.bounding_box()["y"], g
    return btn


with sync_playwright() as p:
    b = p.chromium.launch(
        executable_path=os.environ.get("CHROME_BIN", "/tmp/chromium"),
        headless=True,
        args=["--no-sandbox", "--disable-dev-shm-usage"],
    )
    for key, w, h, app in [
        ("desktop", 1366, 900, False),
        ("mobile", 390, 844, False),
        ("app", 390, 844, True),
        ("320", 320, 568, False),
    ]:
        for g in IDS:
            ctx = b.new_context(
                viewport={"width": w, "height": h},
                device_scale_factor=1,
                is_mobile=w < 500,
                has_touch=w < 500,
                reduced_motion="reduce",
                service_workers="block",
                locale="pt-BR",
            )
            page = ctx.new_page()
            page.set_default_timeout(10000)
            try:
                page.goto(
                    BASE + "?game=" + g + ("&app=1" if app else ""), wait_until="domcontentloaded"
                )
                verify_icon(page, g, w, key)
                if g not in DUELS:
                    cta = page.locator(
                        ".v5-campaign-overview :is(.v5-next-phase,#light-first-phase):visible"
                    )
                    assert cta.count() == 1, (g, key, "CTA")
                    cta.click()
                    page.locator(".approved-play-surface:visible").first.wait_for()
                if w < 500 and g in DUELS:
                    start, board, mode = DUELS[g]
                    if g == "cerco":
                        page.locator("#ce-quick-local:visible").wait_for()
                        page.locator("#ce-customize>summary").click()
                    btn = verify_start(page, start, mode, g)
                    option = page.locator("button[data-vs-map][aria-pressed=false]:visible").first
                    if option.count():
                        chosen = option.get_attribute("data-vs-map")
                        option.click()
                        page.locator('[data-vs-map="' + chosen + '"][aria-pressed=true]').wait_for()
                        if g == "cerco" and not page.locator("#ce-customize").evaluate(
                            "(p)=>p.open"
                        ):
                            page.locator("#ce-customize>summary").click()
                        btn = verify_start(page, start, mode, g)
                    if (
                        page.locator(mode).count()
                        and page.locator(mode + " option[value=competitive]").count()
                    ):
                        page.locator(mode).select_option("competitive")
                        assert page.locator(mode).input_value() == "competitive"
                        btn = verify_start(page, start, mode, g)
                    if key == "mobile":
                        page.evaluate("scrollTo(0,0)")
                        page.screenshot(path=str(OUT / f"{g}-start.png"), animations="disabled")
                    btn.focus()
                    page.set_viewport_size({"width": 1366, "height": 900})
                    page.wait_for_function(
                        '(s)=>!document.querySelector(s)?.classList.contains("mobile-duel-start")',
                        arg=start,
                    )
                    assert btn.evaluate("(b)=>document.activeElement===b")
                    page.set_viewport_size({"width": w, "height": h})
                    btn = verify_start(page, start, mode, g)
                    assert btn.evaluate("(b)=>document.activeElement===b")
                    btn.click()
                    page.locator(board + ":visible").first.wait_for()
                checks.append([key, g, "ok"])
                print(key, g, "OK", flush=True)
            except Exception as e:
                checks.append([key, g, "falha", str(e)[:300]])
                print(key, g, "FAIL", str(e)[:300], flush=True)
            finally:
                ctx.close()
    b.close()
(OUT / "validacao.json").write_text(json.dumps(checks, ensure_ascii=False, indent=2))
print("PASS", sum(x[2] == "ok" for x in checks), "/", len(checks))
assert all(x[2] == "ok" for x in checks)
