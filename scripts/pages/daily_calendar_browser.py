#!/usr/bin/env python3
"""Calendário diário real nos 15 jogos: seleção, data anterior, mapa e partida."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import json, sys
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError):
            pass


BASE = Path(sys.argv[1]).resolve()
OUT = Path(sys.argv[2]).resolve()
OUT.mkdir(parents=True, exist_ok=True)
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(BASE)))
Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}/index.html"
games = [
    ("light", "#scene"),
    ("cut", "#scene"),
    ("pacto", "#c-board"),
    ("sintonia", "#s-boards"),
    ("repasse", "#r-board"),
    ("foz", "#lg-board"),
    ("refugio", "#lg-board"),
    ("renovo", "#lg-board"),
    ("desvio", "#c-board"),
    ("broto", "#b-board"),
    ("cerco", "#ce-board"),
    ("mosaico", "#nv-board"),
    ("quinhao", "#nv-board"),
    ("estalo", "#nv-board"),
    ("acorde", "#nv-board"),
]
profiles = [("mobile", 390, 844, True), ("desktop", 1366, 900, False), ("320", 320, 568, False)]
checks = []
with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path="/tmp/chromium",
        headless=True,
        args=["--no-sandbox", "--disable-dev-shm-usage"],
    )
    for profile, w, h, app in [] if "--offline-only" in sys.argv else profiles:
        subset = games if profile == "mobile" else [games[i] for i in [0, 2, 5, 8, 9, 10, 11, 14]]
        for i, (game, board) in enumerate(subset):
            ctx = browser.new_context(
                viewport={"width": w, "height": h},
                device_scale_factor=1,
                is_mobile=w < 500,
                has_touch=w < 500,
                reduced_motion="reduce",
                locale="pt-BR",
            )
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            try:
                page.goto(
                    f"{base}?game={game}" + ("&app=1" if app else ""),
                    wait_until="domcontentloaded",
                    timeout=20000,
                )
                trigger = page.locator(".daily-archive-trigger:visible")
                trigger.wait_for(timeout=12000)
                assert trigger.count() == 1
                assert trigger.evaluate(
                    "(el)=>{const r=el.getBoundingClientRect();return r.width>=44&&r.height>=44}"
                )
                trigger.click()
                dialog = page.locator("#daily-archive-dialog:modal")
                dialog.wait_for()
                assert dialog.locator(".daily-archive-day").count() >= 28
                assert dialog.evaluate("(d)=>d.scrollWidth<=d.clientWidth+1")
                today = dialog.locator('[aria-current="date"]').get_attribute("data-day")
                assert today
                for b in dialog.locator("button[data-day]").all():
                    if b.get_attribute("data-day") > today:
                        assert b.is_disabled()
                campaign = games.index((game, board)) < 8
                if campaign and dialog.locator('[data-month-step="-1"]').is_enabled():
                    dialog.locator('[data-month-step="-1"]').click()
                    day = dialog.locator("button[data-day]:enabled").last.get_attribute("data-day")
                    assert day < today
                    dialog.locator('button[data-day="%s"]' % day).click()
                else:
                    day = today
                if profile == "mobile" and game in ["light", "pacto", "broto", "mosaico"]:
                    dialog.screenshot(path=str(OUT / f"{game}-calendar.png"))
                dialog.locator("[data-archive-play]").click()
                page.locator(board + ":visible").first.wait_for(timeout=12000)
                assert not page.locator("#daily-archive-dialog").count()
                if not campaign:
                    r = page.evaluate(
                        '([g,d])=>JSON.parse(localStorage.getItem("intuicao.daily-archive.v1")||"{}").games?.[g]?.[d]',
                        [game, day],
                    )
                    assert r and r.get("session"), (game, r)
                    # Entrar/retomar diário não grava nem substitui a partida comum.
                    key = {
                        "desvio": "intuicao.collection.v1",
                        "broto": "intuicao.broto.v1",
                        "cerco": "intuicao.cerco.v1",
                    }.get(game, "intuicao.versus.v1")
                    normal = page.evaluate("(k)=>localStorage.getItem(k)", key)
                    if game not in ["desvio"]:
                        assert not normal or game not in (json.loads(normal).get("games") or {}), (
                            game,
                            normal,
                        )
                elif game == "light":
                    assert page.evaluate('new URL(location.href).searchParams.get("dia")') == day
                if profile == "mobile" and game in ["light", "pacto", "broto", "mosaico"]:
                    page.screenshot(path=str(OUT / f"{game}-daily.png"))
                assert not errors, errors
                checks.append([profile, game, "ok", day])
                print(profile, game, "ok", day, flush=True)
            except Exception as e:
                checks.append([profile, game, "falha", str(e)[:300], errors])
                print(profile, game, "FAIL", str(e)[:300], errors, flush=True)
                page.screenshot(path=str(OUT / f"failure-{profile}-{game}.png"))
            finally:
                ctx.close()
    # Reabre todas as rotas sem conexão depois da primeira preparação do PWA.
    with browser.new_context(
        viewport={"width": 390, "height": 844},
        is_mobile=True,
        has_touch=True,
        reduced_motion="reduce",
        locale="pt-BR",
    ) as ctx:
        page = ctx.new_page()
        page.goto(base + "?app=1&screen=settings", wait_until="domcontentloaded")
        page.wait_for_function("navigator.serviceWorker.controller!==null", timeout=120000)
        page.wait_for_function(
            "document.querySelector('#app-offline-status').textContent.includes('preparados')",
            timeout=120000,
        )
        ctx.set_offline(True)
        for game, board in games:
            page.goto(base + "?app=1&game=" + game, wait_until="domcontentloaded")
            trigger = page.locator(".daily-archive-trigger:visible")
            trigger.click(timeout=12000)
            dialog = page.locator("#daily-archive-dialog:modal")
            if game in [x[0] for x in games[:8]]:
                dialog.locator('[data-month-step="-1"]').click()
                dialog.locator("button[data-day]:enabled").last.click()
            day = dialog.locator("button[aria-pressed=true][data-day]").get_attribute("data-day")
            dialog.locator("[data-archive-play]").click()
            page.locator(board + ":visible").first.wait_for(timeout=12000)
            checks.append(["offline", game, "ok", day])
            print("offline", game, "ok", day, flush=True)
    browser.close()
server.shutdown()
(OUT / "validacao.json").write_text(json.dumps(checks, ensure_ascii=False, indent=2))
assert all(x[2] == "ok" for x in checks), checks
