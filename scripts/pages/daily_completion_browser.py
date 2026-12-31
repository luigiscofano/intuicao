#!/usr/bin/env python3
"""Conclusão diária por ação real; partidas normais nunca são substituídas."""
import json, sys
from pathlib import Path
from functools import partial
from threading import Thread
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError):
            pass


basepath = Path(sys.argv[1]).resolve()
out = Path(sys.argv[2]).resolve()
out.mkdir(exist_ok=True, parents=True)
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(basepath)))
Thread(target=server.serve_forever, daemon=True).start()
root = f"http://127.0.0.1:{server.server_port}/index.html"
CASES = {
    "light": ("2026-11-26", 1, "#scene"),
    "cut": ("2026-12-28", 0, "#scene"),
    "pacto": ("2026-12-21", 0, "#c-board"),
    "sintonia": ("2026-12-06", 1, "#s-boards"),
    "repasse": ("2026-11-18", 5, "#r-board"),
    "foz": ("2026-12-22", 3, "#lg-board"),
    "refugio": ("2026-11-21", 3, "#lg-board"),
    "renovo": ("2026-12-03", 2, "#lg-board"),
}
DUELS = {
    "desvio": ("#c-start-duel", "#c-board"),
    "broto": ("#b-start", "#b-board"),
    "cerco": ("#ce-quick-local", "#ce-board"),
    "mosaico": ("#nv-start", "#nv-board"),
    "quinhao": ("#nv-start", "#nv-board"),
    "estalo": ("#nv-start", "#nv-board"),
    "acorde": ("#nv-start", "#nv-board"),
}


def get_record(page, game, day):
    return page.evaluate(
        '([g,d])=>JSON.parse(localStorage.getItem("intuicao.daily-archive.v1")||"{}").games?.[g]?.[d]??null',
        [game, day],
    )


def calendar_choose(page, game, day):
    page.goto(root + "?app=1&game=" + game, wait_until="domcontentloaded")
    trigger = page.locator(".daily-archive-trigger:visible")
    trigger.click(timeout=15000)
    dialog = page.locator("#daily-archive-dialog:modal")
    while dialog.locator(f'[data-day="{day}"]').count() == 0:
        prev = dialog.locator('[data-month-step="-1"]')
        assert prev.is_enabled(), day
        prev.click()
    dialog.locator(f'[data-day="{day}"]').click()
    return dialog


def archived_play(page, game, day, board):
    dialog = calendar_choose(page, game, day)
    dialog.locator("[data-archive-play]").click()
    page.locator(board + ":visible").first.wait_for(timeout=15000)
    heading = page.locator(".approved-game-position:visible").first
    heading.wait_for()
    assert (
        day.split("-")[2] + "/" + day.split("-")[1] + "/" + day.split("-")[0]
        in heading.inner_text()
    ), (game, heading.inner_text())


def level_module(page, game, index):
    m = {
        "light": ("light-levels.mjs", "lightLevels"),
        "cut": ("cut-campaign.mjs", "cutLevels"),
        "pacto": ("pacto-campaign.mjs", "PACTO_LEVELS"),
        "sintonia": ("sintonia/campaign.mjs", "CAMPAIGN"),
        "repasse": ("repasse/campaign.mjs", "CAMPAIGN"),
    }.get(game, (f"logica/games/{game}/campaign.mjs", "CAMPAIGN"))
    return page.evaluate(
        "async([m,key,i])=> (await import(new URL(m,document.baseURI)))[key][i]", [*m, index]
    )


def click(page, selector):
    page.locator(selector).first.click(timeout=6000)


def campaign_snapshot(page, game):
    return page.evaluate(
        """async g=>{
      const {readCampaignProgress}=await import(new URL('achievements.mjs',document.baseURI));
      const p=readCampaignProgress().games.find(x=>x.id===g);
      const load=k=>JSON.parse(localStorage.getItem(k)||'{}');
      let sessions;
      if(g==='light'||g==='cut') sessions=Object.fromEntries(Object.entries(load('intuicao.campaign.original.v1')).filter(([k])=>k.startsWith(g+':')));
      else if(g==='pacto')sessions=load('intuicao.collection.v1').sessions||{};
      else if(g==='sintonia'||g==='repasse')sessions=load('intuicao.'+g+'.v1').campaign?.sessions||{};
      else sessions=load('intuicao.logica.v1').games?.[g]?.sessions||{};
      return {completed:p?.completed,sessions};
    }""",
        game,
    )


def ordinary_play(page, game, index, board):
    page.goto(root + "?app=1&game=" + game, wait_until="domcontentloaded")
    level = level_module(page, game, index)
    selector = {
        "light": f'[data-level="{index}"]',
        "cut": f'[data-level="{index}"]',
        "pacto": f'[data-new-level="{index}"]',
        "sintonia": f'[data-s-level="{index}"]',
        "repasse": f'[data-r-level="{index}"]',
    }.get(game, f'[data-level-id="{level["id"]}"]')
    tile = page.locator(".level-tile" + selector).first
    tile.wait_for(state="attached")
    if tile.is_hidden():
        toggle = page.locator(".v5-level-band").filter(has=tile).locator(".v5-group-toggle")
        toggle.click()
    tile.click()
    page.locator(board + ":visible").first.wait_for()


def first_campaign_move(page, game, index):
    level = level_module(page, game, index)
    if game == "light":
        i = next(i for i, x in enumerate(level["objects"]) if x["type"] == "mirror")
        page.locator(f'#scene [data-item="{i}"]').press("ArrowRight")
    elif game == "cut":
        page.locator("#scene .cut-grip:visible").first.press("ArrowRight")
    elif game == "pacto":
        click(page, f'#c-board [data-cell="{level["clues"].index(-1)}"]')
    elif game == "sintonia":
        click(page, f'[data-s-direction="{level["solution"][0]}"]')
    elif game == "repasse":
        pos = next(i for i, x in enumerate(level["pieces"]) if x["id"] == level["solution"][0])
        click(page, f'[data-r-piece="{pos}"]')
    elif game == "foz":
        i = next(i for i in range(level["width"] * level["height"]) if i != level["root"])
        click(page, f'#lg-board [data-cell="{i}"] .foz-focus')
    elif game == "refugio":
        i = level["givens"].index(None)
        click(page, f'#lg-board [data-cell="{i}"] .refugio-hit')
    elif game == "renovo":
        a, b, _ = level["solution"][0]
        click(page, f'#lg-board [data-cell="{a}"]')
        click(page, f'#lg-board [data-cell="{b}"]')


def solve_campaign(page, game, index):
    level = level_module(page, game, index)
    if game == "light":
        for i, o in enumerate(level["objects"]):
            if o["type"] != "mirror":
                continue
            grip = page.locator(f'#scene [data-item="{i}"]')
            delta = level["solution"][i] - o["angle"]
            for _ in range(abs(delta)):
                grip.press("ArrowRight" if delta > 0 else "ArrowLeft")
        click(page, "#confirm")
        page.locator("#feedback.success").wait_for(timeout=12000)
    elif game == "cut":
        grip = page.locator("#scene .cut-grip:visible").first
        for _ in range(83):
            grip.press("ArrowLeft")
        click(page, "#confirm")
        page.locator("#feedback").filter(has_text="Corte encontrado!").wait_for(timeout=12000)
    elif game == "pacto":
        for i, clue in enumerate(level["clues"]):
            if clue == -1:
                for j in range([0, 2, 1, 3].index(level["solution"][i]) + 1):
                    click(page, f'#c-board [data-cell="{i}"]')
        page.locator("#c-status").filter(has_text="Correto! Todas as regras").wait_for(
            timeout=12000
        )
    elif game == "sintonia":
        for direction in level["solution"]:
            click(page, f'[data-s-direction="{direction}"]')
        page.locator("#s-status.success").wait_for(timeout=12000)
    elif game == "repasse":
        for piece in level["solution"]:
            pos = next(i for i, p in enumerate(level["pieces"]) if p["id"] == piece)
            click(page, f'[data-r-piece="{pos}"]')
        page.locator("#r-status").filter(
            has_text="Todas as peças retiradas e todas as metas exatas"
        ).wait_for(timeout=12000)
    elif game == "foz":
        neighbors = page.evaluate(
            'async l=>{const {neighborsFor}=await import(new URL("logica/games/foz/engine.mjs",document.baseURI));return Array.from({length:l.width*l.height},(_,i)=>neighborsFor(l,i))}',
            level,
        )
        for i, target in enumerate(level["solution"]):
            if i != level["root"]:
                for j in range(neighbors[i].index(target) + 1):
                    click(page, f'#lg-board [data-cell="{i}"] .foz-focus')
    elif game == "refugio":
        for i, clue in enumerate(level["givens"]):
            if clue is None:
                for j in range(level["solution"][i] + 1):
                    click(page, f'#lg-board [data-cell="{i}"] .refugio-hit')
    elif game == "renovo":
        for a, b, c in level["solution"]:
            for x, y in [(a, b), (b, c)]:
                click(page, f'#lg-board [data-cell="{x}"]')
                click(page, f'#lg-board [data-cell="{y}"]')
    if game in ["foz", "refugio", "renovo"]:
        page.locator("#lg-feedback").filter(has_text="Fase concluída").wait_for(timeout=12000)
    return str(level["id"])


def normal_record(page, game):
    return page.evaluate(
        """g=>{
      if(g==='desvio')return JSON.parse(localStorage.getItem('intuicao.collection.v1')||'{}').sessions??{};
      if(g==='broto'||g==='cerco')return JSON.parse(localStorage.getItem('intuicao.'+g+'.v1')||'{}').state??null;
      return JSON.parse(localStorage.getItem('intuicao.versus.v1')||'{}').games?.[g]??null;
    }""",
        game,
    )


def target_duel(page, game, day=None):
    if game == "desvio":
        return page.locator("#c-board .grid-cell.legal").first
    if game == "broto":
        return page.locator("#b-board [data-b-cell][aria-disabled=false]").first
    if game == "cerco":
        move = page.evaluate(
            """async ([day])=>{
          const {restoreCerco,legalCercoMoves}=await import(new URL('cerco/engine.mjs',document.baseURI));
          const raw=day?JSON.parse(localStorage.getItem('intuicao.daily-archive.v1')).games.cerco[day].session.state:JSON.parse(localStorage.getItem('intuicao.cerco.v1')).state;
          return legalCercoMoves(restoreCerco(raw))[0];
        }""",
            [day],
        )
        click(page, f'[data-ce-cell="{move["from"]}"]')
        return page.locator(f'[data-ce-cell="{move["to"]}"]')
    return page.locator(
        {
            "mosaico": ".mosaico-cell:enabled",
            "quinhao": ".quinhao-basket:enabled:visible,.quinhao-choice:enabled:visible",
            "estalo": ".estalo-cell:enabled",
            "acorde": ".acorde-cell:enabled,.acorde-pass:enabled",
        }[game]
    ).first


def play_duel_move(page, game, day=None):
    el = target_duel(page, game, day)
    el.click(timeout=6000)
    el.click(timeout=6000)


def solve_duel(page, game, day):
    for _ in range(180):
        record = get_record(page, game, day)
        if record.get("completedAt") and not record.get("session"):
            return
        if game == "broto" and page.locator("#b-next-round:visible").count():
            click(page, "#b-next-round")
            continue
        play_duel_move(page, game, day)
    raise AssertionError("Duelo não terminou: " + game)


checks = []
with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path="/tmp/chromium",
        headless=True,
        args=["--no-sandbox", "--disable-dev-shm-usage"],
    )
    only = set(sys.argv[3:])
    for game, (day, index, board) in CASES.items():
        if only and game not in only:
            continue
        with browser.new_context(
            viewport={"width": 390, "height": 844},
            is_mobile=True,
            has_touch=True,
            reduced_motion="reduce",
            locale="pt-BR",
        ) as ctx:
            page = ctx.new_page()
            try:
                # Resolve primeiro a fase comum e mantém seu resultado e tentativa;
                # o diário do mesmo ID precisa começar vazio, não completar ao abrir.
                if game in ["light", "sintonia", "repasse"]:
                    ordinary_play(page, game, index, board)
                    solve_campaign(page, game, index)
                else:
                    page.goto(root + "?app=1&game=" + game, wait_until="domcontentloaded")
                ordinary = campaign_snapshot(page, game)
                assert not get_record(page, game, day)
                archived_play(page, game, day, board)
                assert not get_record(page, game, day).get("completedAt")
                cid = solve_campaign(page, game, index)
                page.wait_for_function(
                    '([g,d])=>JSON.parse(localStorage.getItem("intuicao.daily-archive.v1")||"{}").games?.[g]?.[d]?.completedAt',
                    arg=[game, day],
                    timeout=12000,
                )
                record = get_record(page, game, day)
                assert record["challengeId"] == cid, (game, record, cid)
                assert campaign_snapshot(page, game) == ordinary, (game, "campanha alterada")
                assert (
                    page.locator(
                        ".level-victory-next:visible,#light-victory-next:visible,#lg-victory-next:visible,#s-next:visible,#r-next:visible,#c-next:visible"
                    ).count()
                    == 0
                ), (game, "avançar no diário")
                assert not record.get("session"), (game, "replay precisa começar vazio")
                dialog = calendar_choose(page, game, day)
                assert (
                    dialog.locator(f'[data-day="{day}"]').get_attribute("class").find("is-done")
                    >= 0
                )
                assert dialog.locator("[data-archive-play]").inner_text() == "Jogar novamente"
                if game in ["light", "pacto"]:
                    dialog.screenshot(path=str(out / f"{game}-calendar-done.png"))
                dialog.locator("[data-archive-play]").click()
                page.locator(board + ":visible").first.wait_for()
                assert get_record(page, game, day).get("session"), (game, "novo replay")
                assert get_record(page, game, day)["completedAt"] == record["completedAt"]
                assert campaign_snapshot(page, game) == ordinary, (game, "replay alterou campanha")
                before = get_record(page, game, day)
                first_campaign_move(page, game, index)
                changed = get_record(page, game, day)
                assert changed != before, (game, "movimento não persistiu")
                archived_play(page, game, day, board)
                assert get_record(page, game, day) == changed, (
                    game,
                    "retomada do replay",
                    changed,
                    get_record(page, game, day),
                )
                assert campaign_snapshot(page, game) == ordinary
                checks.append([game, "ok"])
                print(game, "concluído, replay independente", day, flush=True)
            except Exception as e:
                checks.append([game, "falha", str(e)[:200]])
                print(game, "FAIL", str(e), flush=True)
    for game, (start, board) in DUELS.items():
        if only and game not in only:
            continue
        with browser.new_context(
            viewport={"width": 390, "height": 844},
            is_mobile=True,
            has_touch=True,
            reduced_motion="reduce",
            locale="pt-BR",
        ) as ctx:
            page = ctx.new_page()
            try:
                page.goto(root + "?game=" + game + "&app=1", wait_until="domcontentloaded")
                click(page, start)
                page.locator(board + ":visible").wait_for()
                play_duel_move(page, game)
                normal = normal_record(page, game)
                assert normal, (game, normal)
                day = page.evaluate(
                    'new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date())'
                )
                archived_play(page, game, day, board)
                assert normal_record(page, game) == normal, game
                before = get_record(page, game, day)
                play_duel_move(page, game, day)
                partial = get_record(page, game, day)
                assert partial != before
                # Reabrir a data deve retomar o mesmo mapa e curso de jogadas.
                archived_play(page, game, day, board)
                assert get_record(page, game, day) == partial, (game, "retomada")
                solve_duel(page, game, day)
                assert get_record(page, game, day)["completedAt"]
                assert normal_record(page, game) == normal, (game, "partida normal alterada")
                mapid = get_record(page, game, day)["challengeId"]
                dialog = calendar_choose(page, game, day)
                assert dialog.locator("[data-archive-play]").inner_text() == "Jogar novamente"
                if game in ["broto", "mosaico"]:
                    dialog.screenshot(path=str(out / f"{game}-calendar-done.png"))
                dialog.locator("[data-archive-play]").click()
                page.locator(board + ":visible").wait_for()
                assert get_record(page, game, day)["challengeId"] == mapid
                assert get_record(page, game, day).get("session")
                checks.append([game, "ok"])
                print(game, "duelo concluído, retomada e replay, save normal idêntico", flush=True)
            except Exception as e:
                checks.append([game, "falha", str(e)[:240]])
                print(game, "FAIL", str(e)[:240], flush=True)
    browser.close()
server.shutdown()
(out / "completion-validation.json").write_text(json.dumps(checks, ensure_ascii=False, indent=2))
assert all(r[1] == "ok" for r in checks), checks
