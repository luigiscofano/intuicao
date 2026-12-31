"""Ensaios de interação direta nos oito jogos individuais, pelo catálogo real."""

import json
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from gameplay_browser import open_game, PROFILES

GAMES = ["light", "cut", "pacto", "sintonia", "repasse", "foz", "refugio", "renovo"]


def act(page, locator, w):
    if w < 500:
        locator.tap()
    else:
        locator.click()


def logic_state(page, game):
    return page.evaluate(
        """game=>{const g=JSON.parse(localStorage.getItem('intuicao.logica.v1')).games[game];const s=g.sessions[g.lastLevelId];return s.states[s.cursor]}""",
        game,
    )


def logic_level(page, game):
    return page.evaluate(
        """async game=>{const {CAMPAIGN}=await import(new URL(`logica/games/${game}/campaign.mjs`,document.baseURI));return CAMPAIGN[0]}""",
        game,
    )


def win(page, game):
    if game in ["foz", "refugio", "renovo"]:
        page.locator("#lg-feedback").filter(has_text="Fase concluída").wait_for()
    elif game == "light":
        page.get_by_role("heading", name="Fase concluída").wait_for()
    elif game == "pacto":
        page.locator("#c-status").filter(has_text="Correto! Todas as regras").wait_for()
    elif game == "sintonia":
        page.locator("#s-status.success").filter(
            has_text="Todos chegaram aos seus destinos"
        ).wait_for()
        assert page.locator("#s-arrived").inner_text() == "2 / 2"
    elif game == "repasse":
        page.locator("#r-status").filter(
            has_text="Todas as peças retiradas e todas as metas exatas"
        ).wait_for()


def cut_panel_hidden(page):
    assert page.locator("#level-notes").is_hidden()
    assert page.locator("#level-notes").evaluate("n=>n.inert")
    assert (
        page.locator(
            "#cut-mode-basic,#cut-mode-advanced,#cut-control-panel input,#toggle-controls,#advanced-controls"
        )
        .filter(visible=True)
        .count()
        == 0
    )


def cut_open(page, root, w, app, index):
    page.goto(root + ("?app=1" if app else ""), wait_until="domcontentloaded")
    act(page, page.locator(".games [data-game=cut]"), w)
    screen = page.locator(".level-screen:visible").first
    tile = screen.locator(f'.level-tile[data-level="{index}"]')
    tile.wait_for(state="attached")
    toggle = (
        screen.locator(".v5-level-band")
        .filter(has=page.locator(f'.level-tile[data-level="{index}"]'))
        .locator(".v5-group-toggle")
    )
    toggle.wait_for()
    if tile.is_hidden():
        act(page, toggle, w)
    act(page, tile, w)
    page.locator("#scene:visible .cut-grip").first.wait_for()
    cut_panel_hidden(page)


def cut_drag(page, w, grip, dx, dy):
    grip.scroll_into_view_if_needed()
    coords = grip.evaluate(
        """(el,d)=>{
      const m=el.getScreenCTM();
      return [new DOMPoint(0,0).matrixTransform(m),new DOMPoint(d[0],d[1]).matrixTransform(m)].map(p=>[p.x,p.y]);
    }""",
        [dx, dy],
    )
    (x1, y1), (x2, y2) = coords
    if w < 500:
        cdp = page.context.new_cdp_session(page)
        cdp.send(
            "Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x1, "y": y1}]}
        )
        for t in [0.25, 0.5, 0.75, 1]:
            cdp.send(
                "Input.dispatchTouchEvent",
                {
                    "type": "touchMove",
                    "touchPoints": [{"x": x1 + (x2 - x1) * t, "y": y1 + (y2 - y1) * t}],
                },
            )
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    else:
        page.mouse.move(x1, y1)
        page.mouse.down()
        page.mouse.move(x2, y2, steps=8)
        page.mouse.up()


def cut_other_levels(page, root, w, app, output, name):
    # Fases 7 (curva inicial), 46 (fauna) e 80 (Modo Sábio) resolvidas
    # por arraste real; os certificados são lidos apenas pelo teste.
    import math

    for index in (6, 45, 79):
        cut_open(page, root, w, app, index)
        level = page.evaluate(
            """async index=>{const {cutLevels}=await import(new URL('cut-campaign.mjs',document.baseURI));return cutLevels[index]}""",
            index,
        )
        grip = page.locator("#scene [data-item=basic-cut]")
        initial = float(page.locator("#basicTravel").input_value())
        direction = math.radians(level["basicDirection"])
        if index == 6 and w < 500:
            # Dois passos distintos: o primeiro toque depois do arraste
            # desfaz só o último; Enter imediatamente depois desfaz o primeiro.
            grip.press("ArrowRight")
            cut_drag(page, w, grip, math.cos(direction) * 15, math.sin(direction) * 15)
            act(page, page.locator("#undo"), w)
            assert abs(float(page.locator("#basicTravel").input_value()) - initial - 1) < 0.000001
            page.locator("#undo").press("Enter")
            assert abs(float(page.locator("#basicTravel").input_value()) - initial) < 0.000001
        delta = level["certificate"]["travel"] - initial
        cut_drag(page, w, grip, math.cos(direction) * delta, math.sin(direction) * delta)
        reached = float(page.locator("#basicTravel").input_value())
        assert abs(reached - level["certificate"]["travel"]) < 5, (
            index,
            reached,
            level["certificate"]["travel"],
        )
        assert page.locator("#undo").is_enabled()
        act(page, page.locator("#undo"), w)
        assert abs(float(page.locator("#basicTravel").input_value()) - initial) < 0.000001
        page.locator(".v8-more:visible summary").click()
        act(page, page.locator("#redo"), w)
        assert abs(float(page.locator("#basicTravel").input_value()) - reached) < 0.000001
        act(page, page.locator("#reset"), w)
        act(page, page.locator("#restart-original-cancel"), w)
        assert abs(float(page.locator("#basicTravel").input_value()) - reached) < 0.000001
        act(page, page.locator("#reset"), w)
        act(page, page.locator("#restart-original-confirm"), w)
        assert abs(float(page.locator("#basicTravel").input_value()) - initial) < 0.000001
        cut_drag(page, w, grip, math.cos(direction) * delta, math.sin(direction) * delta)
        act(page, page.locator("#confirm"), w)
        page.locator("#feedback").filter(has_text="Corte encontrado!").wait_for()
        cut_panel_hidden(page)
        next_button = page.locator(":is(#next,.level-victory-next):visible")
        assert next_button.count() == (0 if index == 79 else 1), (index, next_button.count())
        page.screenshot(path=output / f"{name}-cut-fase-{index+1}.png")
        # A vitória deixa de disponibilizar avanço após desfazer/reiniciar.
        act(page, page.locator("#undo"), w)
        assert next_button.count() == 0, (index, "avanço após desfazer")
        remaining = level["certificate"]["travel"] - float(
            page.locator("#basicTravel").input_value()
        )
        if abs(remaining) > 0.1:
            cut_drag(
                page, w, grip, math.cos(direction) * remaining, math.sin(direction) * remaining
            )
        act(page, page.locator("#confirm"), w)
        page.locator("#feedback").filter(has_text="Corte encontrado!").wait_for()
        act(page, page.locator("#reset"), w)
        act(page, page.locator("#restart-original-confirm"), w)
        assert next_button.count() == 0, (index, "avanço após reiniciar")
        print("Corte direto:", name, index + 1, "vitória por arraste", flush=True)
    # Simule somente uma tentativa avançada válida previamente gravada, usada
    # como fixture. O jogador continua a partir dela e confirma pelo tabuleiro.
    fixture = page.evaluate(
        """async()=>{const {cutLevels}=await import(new URL('cut-campaign.mjs',document.baseURI));const {basicCutState}=await import(new URL('curves.mjs',document.baseURI));const key='intuicao.campaign.original.v1',data=JSON.parse(localStorage.getItem(key));const id='cut:'+cutLevels[0].id;const state=basicCutState(cutLevels[0]);data[id]={...data[id],cutMode:'advanced',state,cutDrafts:{basic:state,advanced:state}};return data;}"""
    )
    # A saída da partida grava o estado atual. Instale o fixture somente no
    # início do novo documento, antes de app.mjs ler a tentativa antiga.
    page.add_init_script(
        """(()=>{if(!sessionStorage.getItem('qa-cut-advanced-loaded')){sessionStorage.setItem('qa-cut-advanced-loaded','1');localStorage.setItem('intuicao.campaign.original.v1',JSON.stringify("""
        + json.dumps(fixture)
        + """));}})()"""
    )
    cut_open(page, root, w, app, 0)
    for id in ("move-curve", "rotate-curve", "cut"):
        page.locator(f"#scene [data-item={id}]").wait_for()
    move = page.locator("#scene [data-item=move-curve]")
    move.press("ArrowRight")
    assert page.locator("#undo").is_enabled()
    act(page, page.locator("#undo"), w)
    rotate = page.locator("#scene [data-item=rotate-curve]")
    rotate.press("ArrowRight")
    assert page.locator("#undo").is_enabled()
    act(page, page.locator("#undo"), w)
    delta = -82.8
    cut_drag(page, w, page.locator("#scene [data-item=cut]"), delta, 0)
    act(page, page.locator("#confirm"), w)
    page.locator("#feedback").filter(has_text="Corte encontrado!").wait_for()
    page.screenshot(path=output / f"{name}-cut-avancado-salvo.png")
    # Modo Sem Parar: alças livres e opções próprias continuam disponíveis.
    page.goto(root + ("?app=1" if app else ""), wait_until="domcontentloaded")
    act(page, page.locator(".games [data-game=cut]"), w)
    act(page, page.locator("#selection-free:visible"), w)
    page.locator("#scene [data-item=move-curve]").wait_for()
    cut_panel_hidden(page)
    assert page.locator("#original-endless").is_visible()
    page.locator("#scene [data-item=move-curve]").press("Shift+ArrowRight")
    assert page.locator("#undo").is_enabled()
    act(page, page.locator("#undo"), w)
    page.screenshot(path=output / f"{name}-cut-sem-parar.png")
    print("Corte direto:", name, "modo avançado salvo e Sem Parar OK", flush=True)


def check(page, root, game, w, app, output, name):
    open_game(page, root, game, app)
    if game == "light":
        mirror = page.locator("#scene").get_by_role("button", name="Espelho", exact=False).first
        for _ in range(31):
            mirror.press("ArrowRight")
        act(page, page.get_by_role("button", name="Disparar raios", exact=True), w)
        win(page, game)
    elif game == "cut":
        assert page.locator("#level-notes").is_hidden()
        assert (
            page.locator("#cut-mode-basic,#cut-mode-advanced,#cut-control-panel input")
            .filter(visible=True)
            .count()
            == 0
        )
        grip = page.locator("#scene .cut-grip:visible").first
        first = grip.get_attribute("aria-label")
        original = float(page.locator("#basicTravel").input_value())
        grip.press("Shift+ArrowRight")
        assert abs(float(page.locator("#basicTravel").input_value()) - original - 0.1) < 0.000001
        act(page, page.locator("#undo"), w)
        assert abs(float(page.locator("#basicTravel").input_value()) - original) < 0.000001
        grip.press("ArrowRight")
        assert page.locator("#undo").is_enabled()
        act(page, page.locator("#undo"), w)
        assert page.locator("#undo").is_disabled()
        assert page.locator("#confirm").is_visible()
        for _ in range(83):
            grip.press("ArrowLeft")
        act(page, page.locator("#confirm"), w)
        page.locator("#feedback").filter(has_text="Corte encontrado!").wait_for()
        page.screenshot(path=output / f"{name}-cut-fase-1.png")
    elif game == "pacto":
        level = page.evaluate(
            "async()=>{const {PACTO_LEVELS}=await import(new URL('pacto-campaign.mjs',document.baseURI));return PACTO_LEVELS[0]}"
        )
        i = level["clues"].index(-1)
        cell = page.locator(f'#c-board [data-cell="{i}"]')
        original = cell.get_attribute("aria-label")
        cycle = []
        for _ in range(5):
            act(page, cell, w)
            cycle.append(cell.get_attribute("aria-label"))
        assert len(set(cycle)) == 5 and cycle[-1] == original, cycle
        for i, clue in enumerate(level["clues"]):
            if clue == -1:
                for _ in range([0, 2, 1, 3].index(level["solution"][i]) + 1):
                    act(page, page.locator(f'#c-board [data-cell="{i}"]'), w)
        win(page, game)
    elif game == "sintonia":
        act(page, page.locator("[data-s-direction=up]"), w)
        win(page, game)
    elif game == "repasse":
        act(page, page.locator("[data-r-piece]:visible").first, w)
        win(page, game)
    elif game == "foz":
        assert page.locator("#lg-tools button").count() == 0
        level = logic_level(page, game)
        sol = page.evaluate(
            """async()=>{const {CAMPAIGN}=await import(new URL('logica/games/foz/campaign.mjs',document.baseURI));const {solutionState,neighborsFor}=await import(new URL('logica/games/foz/engine.mjs',document.baseURI));return {arrows:solutionState(CAMPAIGN[0]).arrows,neighbors:Array.from({length:CAMPAIGN[0].width*CAMPAIGN[0].height},(_,i)=>neighborsFor(CAMPAIGN[0],i))}}"""
        )
        i = next(i for i, arr in enumerate(sol["neighbors"]) if i != level["root"] and arr)
        cell = page.locator(f'#lg-board [data-cell="{i}"] .foz-focus')
        for neighbor in sol["neighbors"][i]:
            act(page, cell, w)
            assert logic_state(page, game)["arrows"][i] == neighbor
        act(page, cell, w)
        assert logic_state(page, game)["arrows"][i] == -1
        for i, target in enumerate(sol["arrows"]):
            if i != level["root"]:
                for _ in range(sol["neighbors"][i].index(target) + 1):
                    act(page, page.locator(f'#lg-board [data-cell="{i}"] .foz-focus'), w)
        win(page, game)
    elif game == "refugio":
        assert page.locator("#lg-tools button").count() == 0
        level = logic_level(page, game)
        sol = page.evaluate(
            """async()=>{const {CAMPAIGN}=await import(new URL('logica/games/refugio/campaign.mjs',document.baseURI));const {solutionState}=await import(new URL('logica/games/refugio/engine.mjs',document.baseURI));return solutionState(CAMPAIGN[0]).cells}"""
        )
        i = level["givens"].index(None)
        cell = page.locator(f'#lg-board [data-cell="{i}"] .refugio-hit')
        for value in [0, 1, None]:
            act(page, cell, w)
            assert logic_state(page, game)["cells"][i] == value
        for i, clue in enumerate(level["givens"]):
            if clue is None:
                for _ in range(sol[i] + 1):
                    act(page, page.locator(f'#lg-board [data-cell="{i}"] .refugio-hit'), w)
        win(page, game)
    elif game == "renovo":
        assert page.locator("#lg-tools button").count() == 0

        def piece(i):
            return page.locator(f'#lg-board [data-cell="{i}"]')

        def draw(a, b):
            act(page, piece(a), w)
            assert logic_state(page, game)["selected"] == a, (a, b, logic_state(page, game))
            act(page, piece(b), w)
            assert sorted([a, b]) in logic_state(page, game)["links"], (
                a,
                b,
                logic_state(page, game),
            )

        level = logic_level(page, game)
        # Um trecho curto e outro comprido: remoção direta, undo/redo, teclado e cancelamento.
        draw(1, 2)
        draw(4, 24)
        assert logic_state(page, game)["links"] == [[1, 2], [4, 24]]
        target = page.locator('[data-link-from="1"][data-link-to="2"] .renovo-link-hit')
        # A geometria de um path horizontal não tem altura: medir seu ponto real.
        x, y = target.evaluate(
            "el=>{const p=el.getPointAtLength(el.getTotalLength()/2);const point=p.matrixTransform(el.getScreenCTM());return [point.x,point.y]}"
        )
        assert page.evaluate(
            "([x,y])=>!!document.elementFromPoint(x,y)?.closest('[data-renovo-link]')", [x, y]
        )
        if w < 500:
            page.touchscreen.tap(x, y)
        else:
            page.mouse.click(x, y)
        assert logic_state(page, game)["links"] == [[4, 24]]
        act(page, page.locator("#lg-undo"), w)
        assert logic_state(page, game)["links"] == [[1, 2], [4, 24]]
        page.locator(".v8-more summary").click()
        act(page, page.locator("#lg-redo"), w)
        assert logic_state(page, game)["links"] == [[4, 24]]
        link = page.locator('[data-link-from="4"][data-link-to="24"]')
        # Arrastar o dedo sobre uma linha existente não é um toque para apagá-la.
        page.locator("#lg-board").scroll_into_view_if_needed()
        path = link.locator(".renovo-link-hit")
        coords = path.evaluate(
            "el=>[0.3,0.7].map(t=>{const p=el.getPointAtLength(el.getTotalLength()*t).matrixTransform(el.getScreenCTM());return [p.x,p.y]})"
        )
        (x1, y1), (x2, y2) = coords
        assert page.evaluate(
            "([x,y])=>!!document.elementFromPoint(x,y)?.closest('[data-renovo-link]')", [x1, y1]
        )
        if w < 500:
            cdp = page.context.new_cdp_session(page)
            cdp.send(
                "Input.dispatchTouchEvent",
                {"type": "touchStart", "touchPoints": [{"x": x1, "y": y1}]},
            )
            cdp.send(
                "Input.dispatchTouchEvent",
                {"type": "touchMove", "touchPoints": [{"x": x2, "y": y2}]},
            )
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        else:
            page.mouse.move(x1, y1)
            page.mouse.down()
            page.mouse.move(x2, y2, steps=8)
            page.mouse.up()
        assert logic_state(page, game)["links"] == [[4, 24]]
        link.focus()
        link.press("Enter")
        assert logic_state(page, game)["links"] == []
        act(page, piece(1), w)
        assert logic_state(page, game)["selected"] == 1
        page.keyboard.press("Escape")
        assert (
            logic_state(page, game)["selected"] is None and logic_state(page, game)["links"] == []
        )
        # Desenhar por arraste, com ponteiro real. Móvel usa o CDP de toque.
        a, b = piece(1), piece(2)
        a.scroll_into_view_if_needed()
        aa, bb = a.bounding_box(), b.bounding_box()
        x1, y1 = aa["x"] + aa["width"] / 2, aa["y"] + aa["height"] / 2
        x2, y2 = bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2
        if w < 500:
            cdp = page.context.new_cdp_session(page)
            cdp.send(
                "Input.dispatchTouchEvent",
                {"type": "touchStart", "touchPoints": [{"x": x1, "y": y1}]},
            )
            for t in [0.25, 0.5, 0.75, 1]:
                cdp.send(
                    "Input.dispatchTouchEvent",
                    {
                        "type": "touchMove",
                        "touchPoints": [{"x": x1 + (x2 - x1) * t, "y": y1 + (y2 - y1) * t}],
                    },
                )
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        else:
            page.mouse.move(x1, y1)
            page.mouse.down()
            page.mouse.move(x2, y2, steps=8)
            page.mouse.up()
        assert logic_state(page, game)["links"] == [[1, 2]]
        page.screenshot(path=output / f"{name}-renovo-traco.png")
        for a, b, c in level["solution"]:
            for x, y in [(a, b), (b, c)]:
                if sorted([x, y]) not in logic_state(page, game)["links"]:
                    draw(x, y)
        expected = sorted(
            sorted([a, b]) for triple in level["solution"] for a, b in zip(triple, triple[1:])
        )
        assert logic_state(page, game) == {"links": expected, "selected": None}
        win(page, game)
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    candidates = page.locator(
        ":is(#next,#c-next,#s-next,#r-next,#lg-victory-next,#light-victory-next,.level-victory-next):visible"
    )
    assert candidates.count() == 1, (game, "uma ação de vitória", candidates.count())
    assert candidates.first.is_enabled()
    assert page.locator(".level-arrow:visible").count() == 0
    if game in ["light", "cut", "renovo"]:
        page.screenshot(path=output / f"{name}-{game}.png")
    act(page, candidates.first, w)
    assert candidates.count() == 0, (game, "nova fase sem avanço")
    assert page.locator(".level-arrow:visible").count() == 0
    assert page.locator(".approved-game-heading:visible .approved-game-position").is_visible()
    if game == "cut":
        cut_other_levels(page, root, w, app, output, name)
    print("Interação direta:", name, game, "OK", flush=True)


if __name__ == "__main__":
    root = sys.argv[1].rstrip("/") + "/"
    out = Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(
            executable_path=os.environ.get("CHROME_BIN", "/usr/bin/google-chrome")
        )
        for w, h, app in PROFILES:
            with b.new_context(
                viewport={"width": w, "height": h},
                has_touch=w < 500,
                is_mobile=w < 500,
                reduced_motion="reduce",
                service_workers="allow" if app else "block",
            ) as ctx:
                page = ctx.new_page()
                errors = []
                page.on("pageerror", lambda e: errors.append(str(e)))
                name = f'{w}-{"app" if app else "web"}'
                if app:
                    page.goto(root + "?app=1", wait_until="domcontentloaded")
                    page.wait_for_function(
                        "navigator.serviceWorker.controller!==null", timeout=120000
                    )
                    ctx.set_offline(True)
                for game in GAMES:
                    check(page, root, game, w, app, out, name)
                if app:
                    print("PWA: oito vitórias com rede indisponível", flush=True)
                assert not errors, errors
        b.close()
