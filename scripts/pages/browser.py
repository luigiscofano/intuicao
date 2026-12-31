"""Verifica uma publicação pelo navegador em perfis descartáveis, sem conta."""

import argparse
import json
import os
from collections import deque
from contextlib import contextmanager
from pathlib import Path
from statistics import median
from tempfile import TemporaryDirectory
from urllib.parse import urljoin, urlsplit

from playwright.sync_api import Error as BrowserError, sync_playwright

# Controles reais de seleção e tabuleiro. O catálogo de produção define os casos.
SCREENS = {}
for games, start, board in [
    ("light cut", ".level-tile", "#scene"),
    ("pacto", "[data-new-level]", "#c-board"),
    ("sintonia", "[data-s-level]", "#s-boards"),
    ("repasse", ".level-tile", "#r-board"),
    ("foz refugio renovo", ".logic-level", "#lg-board"),
    ("desvio", "#c-start-duel", "#c-board"),
    ("broto", "#b-start", "#b-board"),
    ("cerco", "#ce-quick-local", "#ce-board"),
    ("mosaico quinhao estalo acorde", "#nv-start", "#nv-board"),
]:
    SCREENS.update({game: (start, board) for game in games.split()})


def capture(page, path):
    page.mouse.move(0, 0)
    page.evaluate("document.fonts.ready")
    # Os atlas de Sintonia são fundos CSS grandes. document.images não os inclui.
    page.evaluate(
        r"""async () => {
      const images = [...document.images].filter(i => i.currentSrc && i.getClientRects().length);
      const urls = new Set();
      for (const el of document.querySelectorAll('main *,header *,footer *')) {
        if (!el.getClientRects().length) continue;
        for (const pseudo of [null, '::before', '::after']) {
          const style = getComputedStyle(el, pseudo);
          for (const property of [style.backgroundImage, style.maskImage]) {
            for (const match of property.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
              if (/^https?:/.test(match[1])) urls.add(match[1]);
            }
          }
        }
      }
      for (const url of urls) { const img = new Image(); img.src = url; images.push(img); }
      await Promise.all(images.map(async img => {
        try { await img.decode(); } catch { throw Error("Falha ao decodificar " + img.src); }
      }));
    }"""
    )
    # Aguarde o enquadramento por rAF usado pelo próprio jogo. Registre a posição
    # natural e use a mesma âncora de rolagem nas duas origens para comparar pixels.
    geometry = page.evaluate(
        """async (board) => {
      const anchor = board ? document.querySelector('.approved-game-section:not([hidden]) .approved-game-heading') : null;
      function rect() {
        const r = anchor?.getBoundingClientRect();
        return [scrollY, r ? r.top + scrollY : 0, document.documentElement.scrollHeight];
      }
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
      let last = '', steady = 0;
      for (let i = 0; i < 120 && steady < 12; i++) {
        await frame();
        const signature = JSON.stringify(rect());
        steady = signature === last ? steady + 1 : 0;
        last = signature;
      }
      const natural = rect();
      if (anchor) scrollTo({top: Math.max(0, natural[1]-24), behavior:'instant'});
      else scrollTo({top:0, behavior:'instant'});
      await frame(); await frame();
      return {natural, comparison:rect()};
    }""",
        path.stem.endswith("-jogo"),
    )
    path.with_suffix(".json").write_text(json.dumps(geometry))
    page.screenshot(path=path, animations="disabled")


def new_context(browser, width, height, *, service_workers="block"):
    # Os cenários descartáveis verificam as ações e dados isolados, não a
    # instalação do PWA. Sem isso cada um solicita novamente todo o cache
    # estático em paralelo à navegação pública. A matriz principal e os
    # testes explícitos de instalação/offline mantêm o worker habilitado.
    context = browser.new_context(
        viewport={"width": width, "height": height},
        device_scale_factor=1,
        reduced_motion="reduce",
        locale="pt-BR",
        timezone_id="America/Sao_Paulo",
        has_touch=width < 500,
        is_mobile=width < 500,
        service_workers=service_workers,
    )
    # Semente e data controladas somente no perfil de teste.
    context.add_init_script(
        "let seed=421; Math.random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);"
    )
    return context


@contextmanager
def diagnosed_scenario(browser, base, width, height, name):
    """Identifica se a falha nasceu na rede, no JavaScript ou na navegação."""
    with new_context(browser, width, height) as context:
        page = context.new_page()
        failures = deque(maxlen=30)
        origin = urlsplit(base).netloc

        def on_response(response):
            url = urlsplit(response.url)
            if url.netloc == origin and response.status >= 400:
                failures.append(f"HTTP {response.status} {url.path}")

        def on_failed_request(request):
            if request.failure != "net::ERR_ABORTED":
                failures.append(f"{request.failure}: {urlsplit(request.url).path}")

        page.on("response", on_response)
        page.on("requestfailed", on_failed_request)
        page.on("pageerror", lambda exc: failures.append(f"JavaScript: {str(exc)[:500]}"))
        try:
            yield page
        except (AssertionError, BrowserError):
            print(f"Falha no cenário {name} ({width} px): {page.url}", flush=True)
            for failure in failures:
                print(f"  {failure}", flush=True)
            # A coleta não deve substituir a falha original se a página já encerrou.
            try:
                body = page.locator("body")
                state = body.evaluate(
                    """() => ({
                    documento: document.readyState,
                    titulo: document.title,
                    painel: document.querySelector('.approved-game-section:not([hidden])')?.id,
                    catalogoVisivel: !!document.querySelector('#main>.games:not([hidden])')?.getClientRects().length,
                    telaSelecao: [...document.querySelectorAll('.level-screen')].find(n => n.getClientRects().length)?.className,
                    regrasSelecao: document.querySelectorAll('.v5-rule-header').length
                })""",
                    timeout=1000,
                )
                print(f"  Estado final: {json.dumps(state, ensure_ascii=False)}", flush=True)
            except BrowserError:
                print("  Não foi possível consultar o estado da página.", flush=True)
            raise


def measure_first_play(browser, base, out):
    """Mede a rota pública sem inserir instrumentação no código entregue."""
    results = {}
    for profile, width, height, cpu in [
        ("desktop", 1280, 900, 1),
        ("celular-emulado", 390, 844, 4),
    ]:
        samples = []
        for _ in range(3):
            with new_context(browser, width, height, service_workers="allow") as context:
                # Amplia o buffer antes do primeiro carregamento para não truncar a amostra.
                context.add_init_script(
                    """(() => {
                    const capacity = 2000;
                    window.firstPlayResources = { capacity, saturated: false };
                    performance.setResourceTimingBufferSize(capacity);
                    performance.addEventListener('resourcetimingbufferfull', () => {
                        window.firstPlayResources.saturated = true;
                    });
                })()"""
                )
                page = context.new_page()
                page.emulate_media(reduced_motion="no-preference")
                cdp = context.new_cdp_session(page)
                cdp.send("Emulation.setCPUThrottlingRate", {"rate": cpu})
                page.goto(base, wait_until="domcontentloaded")
                open_game = page.locator("#library-feature").get_by_role(
                    "link", name="Jogar Reflexos"
                )
                open_game.wait_for()
                nav, home_ms = page.evaluate("[performance.timeOrigin, performance.now()]")

                def activate(locator):
                    if width < 500:
                        locator.tap()
                    else:
                        locator.click()

                activate(open_game)
                activate(page.get_by_role("button", name="Jogar fase 1", exact=True))
                shoot = page.get_by_role("button", name="Disparar raios", exact=True)
                shoot.wait_for()
                # Observe do início do evento de entrada ao primeiro quadro com resposta visível.
                playing = page.evaluate(
                    """() => {
                    const metrics = { board: performance.timeOrigin + performance.now(), input: null };
                    window.firstPlayProbe = metrics;
                    document.querySelector('#confirm').addEventListener('click', () => {
                        const began = performance.now();
                        function observe() {
                            const stage = document.querySelector('#light-first-phase-guide').dataset.step;
                            if (stage === 'observe' || stage === 'result') {
                                const observed = performance.now();
                                metrics.firstAction = performance.timeOrigin + observed;
                                metrics.input = observed - began;
                                return;
                            }
                            requestAnimationFrame(observe);
                        }
                        requestAnimationFrame(observe);
                    }, { capture: true, once: true });
                    const resources = performance.getEntriesByType('resource');
                    const { capacity, saturated } = window.firstPlayResources;
                    const counts = Object.create(null);
                    let visibleBytes = 0;
                    let zeroBytes = 0;
                    for (const resource of resources) {
                        const initiator = resource.initiatorType || 'outro';
                        counts[initiator] = (counts[initiator] || 0) + 1;
                        visibleBytes += resource.transferSize;
                        if (resource.transferSize === 0) zeroBytes++;
                    }
                    const legacyOrbitaLoaded = resources.some(resource =>
                        new URL(resource.name).pathname.endsWith('/orbita/catalog-legacy1000.mjs')
                    );
                    return { board_ms: metrics.board, resources: resources.length, counts, legacyOrbitaLoaded,
                             saturated: saturated || resources.length >= capacity,
                             zero_bytes: zeroBytes, visible_bytes: visibleBytes || null };
                }"""
                )
                assert not playing[
                    "legacyOrbitaLoaded"
                ], "O catálogo arquivado de ÓRBITA não pertence à abertura"
                activate(shoot)
                page.wait_for_function("window.firstPlayProbe.input !== null")
                given = page.evaluate("window.firstPlayProbe")
                samples.append(
                    {
                        "biblioteca_ms": round(home_ms, 1),
                        "tabuleiro_ms": round(playing["board_ms"] - nav, 1),
                        "primeira_acao_ms": round(given["firstAction"] - nav, 1),
                        "resposta_ms": round(given["input"], 1),
                        "recursos_ate_tabuleiro": (
                            None if playing["saturated"] else playing["resources"]
                        ),
                        "bytes_visiveis_ate_tabuleiro": (
                            None if playing["saturated"] else playing["visible_bytes"]
                        ),
                        "entradas_sem_bytes_informados": playing["zero_bytes"],
                        "buffer_saturado": playing["saturated"],
                        "entradas_registradas": playing["resources"],
                        "entradas_por_iniciador": playing["counts"],
                    }
                )
        summary = {}
        for key in (
            "biblioteca_ms",
            "tabuleiro_ms",
            "primeira_acao_ms",
            "resposta_ms",
            "recursos_ate_tabuleiro",
            "bytes_visiveis_ate_tabuleiro",
            "entradas_sem_bytes_informados",
        ):
            values = [sample[key] for sample in samples]
            summary[key] = round(median(values), 1) if None not in values else None
        summary["amostras_com_buffer_saturado"] = sum(
            sample["buffer_saturado"] for sample in samples
        )
        results[profile] = {
            "viewport": [width, height],
            "cpu": cpu,
            "amostras": samples,
            "medianas": summary,
        }
    out.mkdir(parents=True, exist_ok=True)
    (out / "primeira-jogada.json").write_text(
        json.dumps({"origem": base, "perfis": results}, indent=2) + "\n"
    )
    for profile, result in results.items():
        print(f"Primeira jogada · {profile} · n=3: {json.dumps(result['medianas'])}", flush=True)


def check_light_first_phase(page, base, width):
    page.goto(urljoin(base, "?game=light"))
    entry = page.get_by_role("button", name="Jogar fase 1", exact=True)
    entry.wait_for()
    for control in ("#selection-rules", "#selection-daily", "#selection-free"):
        assert entry.evaluate(
            "(el, selector) => !!(el.compareDocumentPosition(document.querySelector(selector)) & Node.DOCUMENT_POSITION_FOLLOWING)",
            control,
        )
    if width < 500:
        entry.tap()
    else:
        entry.focus()
        page.keyboard.press("Enter")
    page.locator("#scene").wait_for()
    direct = page.url
    assert "fase=" in direct and "dia=" not in direct
    page.go_back()
    entry.wait_for()
    assert "fase=" not in page.url
    page.locator('#level-grid [data-level="0"]').click()
    assert page.url == direct
    page.goto(urljoin(base, "?game=cut"))
    page.locator("#level-grid .level-tile:visible").first.wait_for()
    assert page.locator("#light-first-phase").is_hidden()


def check_light_first_phase_guide(page, base, width):
    page.emulate_media(reduced_motion="reduce")
    try:
        page.goto(urljoin(base, "?game=light"))
        page.locator("#light-first-phase").click()
        guide = page.locator("#light-first-phase-guide")
        assert guide.get_attribute("data-step") == "rotate"
        mirror = page.locator("#scene").get_by_role("button", name="Espelho", exact=False).first
        mirror.press("ArrowRight")
        assert guide.get_attribute("data-step") == "fire"
        # Desfazer volta à posição inicial e muda a dica sem depender de outro save.
        page.get_by_role("button", name="Desfazer", exact=True).click()
        assert guide.get_attribute("data-step") == "rotate"
        fire = page.get_by_role("button", name="Disparar raios", exact=True)
        advance = page.get_by_role("button", name="Próxima fase", exact=True)
        assert advance.is_hidden()
        if width < 500:
            fire.tap()
        else:
            fire.press("Enter")
        assert guide.get_attribute("data-step") == "result"
        assert "parou na borda" in guide.inner_text()
        assert advance.is_hidden()
        # O ângulo inicial (-76°) precisa de 31 passos para o centro do alvo (-45°).
        for _ in range(31):
            mirror.press("ArrowRight")
        fire.click()
        assert guide.inner_text() == "O raio chegou ao alvo."
        assert page.get_by_role("heading", name="Fase concluída").is_visible()
        first_phase_url = page.url
        if width < 500:
            advance.tap()
        else:
            advance.press("Enter")
        assert "fase=" in page.url and page.url != first_phase_url
        assert guide.is_hidden()
        assert advance.is_hidden()
        assert page.locator("#confirm").evaluate("(button) => document.activeElement === button")
        next_phase_url = page.url
        page.reload()
        assert page.url == next_phase_url and advance.is_hidden()
    finally:
        page.emulate_media(reduced_motion="no-preference")


def check_cerco_quick_start(page, base, width):
    def activate(button):
        if width < 500:
            button.tap()
        else:
            button.focus()
            page.keyboard.press("Enter")

    def save():
        return page.evaluate("JSON.parse(localStorage.getItem('intuicao.cerco.v1'))")

    page.goto(urljoin(base, "?game=cerco"))
    bot = page.get_by_role("button", name="Contra o bot", exact=True)
    local = page.get_by_role("button", name="Duas pessoas neste dispositivo", exact=True)
    assert not page.locator("#ce-customize").evaluate("(details) => details.open")
    assert page.locator("#ce-start").is_hidden()
    activate(page.locator("#ce-customize-toggle"))
    page.locator('[data-vs-map="lago"]').click()
    assert page.locator("#ce-customize").evaluate("(details) => details.open")
    assert page.locator('[data-vs-map="lago"]').get_attribute("aria-pressed") == "true"
    activate(local)
    page.locator("#ce-board").wait_for()
    assert page.locator("[data-ce-cell]").count() == 25
    assert "Clássico" in page.locator(".ce-active-map").inner_text()
    assert save()["config"]["mode"] == "local"
    activate(page.locator('[data-ce-cell="0"]'))
    activate(page.locator('[data-ce-cell="5"]'))
    activate(page.locator('[data-ce-cell="5"]'))
    page.locator('[data-ce-cell="0"].ce-barrier').wait_for()
    original = save()
    assert original["state"]["turn"] == 1
    page.reload()
    local.wait_for()
    assert page.locator("#ce-resume").is_visible()
    page.once("dialog", lambda dialog: dialog.dismiss())
    activate(bot)
    protected = save()
    for key in ("matchId", "state", "config"):
        assert protected[key] == original[key]
    page.once("dialog", lambda dialog: dialog.accept())
    activate(bot)
    page.locator("#ce-board").wait_for()
    assert page.locator("[data-ce-cell]").count() == 25
    config = save()["config"]
    assert config["mode"] == "bot" and config["difficulty"] == "intermediate"
    assert page.locator(".ce-team-0.ce-current .ce-turn-badge").inner_text() == "Sua vez"
    assert page.locator("#ce-turn").inner_text() == "Sua vez: Time Verde"
    # Registre o rótulo do bot mesmo se a busca terminar entre dois comandos.
    page.evaluate(
        """() => {
        const teams = document.querySelector('#ce-teams');
        window.cercoBotTurnSeen = false;
        new MutationObserver(records => {
            for (const record of records) {
                for (const node of record.addedNodes) {
                    if (node.nodeType !== 1) continue;
                    const badge = node.querySelector('.ce-turn-badge');
                    if (node.matches('.ce-team-1.ce-current') &&
                        ['Vez do bot', 'Bot pensando'].includes(badge?.textContent)) {
                        window.cercoBotTurnSeen = true;
                    }
                }
            }
        }).observe(teams, { childList: true });
    }"""
    )
    assert save()["matchId"] != original["matchId"]
    assert save()["state"]["turn"] == 0
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    activate(page.locator('[data-ce-cell="0"]'))
    activate(page.locator('[data-ce-cell="5"]'))
    activate(page.locator('[data-ce-cell="5"]'))
    page.wait_for_function("JSON.parse(localStorage.getItem('intuicao.cerco.v1')).state.turn === 2")
    page.wait_for_function("window.cercoBotTurnSeen")
    page.locator(".ce-team-0.ce-current .ce-turn-badge").wait_for()
    assert page.locator("#ce-turn").inner_text() == "Sua vez: Time Verde"


def open_more_options(page, width):
    """Abre o painel real como o jogador, mantendo o teste acessível por toque e teclado."""
    details = page.locator(".v8-more:visible").first
    assert not details.evaluate("(node) => node.open")
    summary = details.locator("summary")
    if width < 500:
        summary.tap()
    else:
        summary.focus()
        page.keyboard.press("Enter")
    assert details.evaluate("(node) => node.open")


def check_cerco_latest_barrier(page, base, width):
    def activate(selector):
        control = page.locator(selector)
        if width < 500:
            control.tap()
        else:
            control.focus()
            page.keyboard.press("Enter")

    def preview(origin, destination):
        activate(f'[data-ce-cell="{origin}"]')
        activate(f'[data-ce-cell="{destination}"]')
        page.locator(f'[data-ce-cell="{origin}"].ce-future-barrier').wait_for()
        assert not page.locator(f'[data-ce-cell="{origin}"]').evaluate(
            "(cell) => cell.classList.contains('ce-latest-barrier')"
        )

    def highlighted(origin, count):
        mark = page.locator(f'[data-ce-cell="{origin}"].ce-latest-barrier')
        mark.wait_for()
        assert page.locator("#ce-board .ce-latest-barrier").count() == 1
        assert page.locator("#ce-board .ce-barrier").count() == count
        assert "Barreira da última jogada" in mark.get_attribute("aria-label")
        assert (
            mark.evaluate("(cell) => getComputedStyle(cell, '::after').borderTopStyle") == "dashed"
        )
        assert mark.locator(".ce-barrier-mark").inner_text() == "×"
        previous = page.locator("#ce-board .ce-barrier:not(.ce-latest-barrier) .ce-barrier-mark")
        assert previous.all_inner_texts() == ["—"] * (count - 1)

    # Exercite a animação no desktop e o fechamento instantâneo no celular.
    if width >= 500:
        page.emulate_media(reduced_motion="no-preference")
    page.goto(urljoin(base, "?game=cerco"))
    activate("#ce-quick-local")
    preview(0, 5)
    assert page.locator("#ce-board .ce-latest-barrier").count() == 0
    activate('[data-ce-cell="5"]')
    highlighted(0, 1)
    preview(20, 15)
    highlighted(0, 1)
    activate('[data-ce-cell="15"]')
    highlighted(20, 2)
    page.once("dialog", lambda dialog: dialog.accept())
    activate("#ce-undo")
    highlighted(0, 1)
    # Refazer foi recolhido em Mais opções, sem trocar o seu handler.
    assert page.locator("#ce-redo").is_hidden()
    open_more_options(page, width)
    assert page.locator("#ce-redo").is_visible() and page.locator("#ce-redo").is_enabled()
    page.once("dialog", lambda dialog: dialog.accept())
    activate("#ce-redo")
    highlighted(20, 2)
    page.reload()
    activate("#ce-resume")
    highlighted(20, 2)


def check_cerco_turn_until_result(page, base, width):
    def activate(selector):
        control = page.locator(selector)
        if width < 500:
            control.tap()
        else:
            control.focus()
            page.keyboard.press("Enter")

    page.emulate_media(reduced_motion="reduce")
    page.goto(urljoin(base, "?game=cerco"))
    # Use uma configuração personalizada para que um retorno aos padrões seja detectado.
    activate("#ce-customize-toggle")
    page.locator("#ce-mascot-0").select_option(index=1)
    page.locator("#ce-mascot-1").select_option(index=2)
    activate("#ce-start")
    page.locator("#ce-board").wait_for()
    # A regra completa começa recolhida; abra e feche pelo controle existente.
    page.locator("#ce-rules-sidebar").wait_for(state="hidden")
    assert page.locator("#ce-rules").get_attribute("aria-expanded") == "false"
    activate("#ce-rules")
    page.locator("#ce-rules-sidebar").wait_for(state="visible")
    assert page.locator("#ce-rules").get_attribute("aria-expanded") == "true"
    activate("#ce-rules")
    # O toggle de <details> é entregue pelo navegador depois do gesto.
    page.locator("#ce-rules-sidebar").wait_for(state="hidden")
    assert page.locator("#ce-rules").get_attribute("aria-expanded") == "false"
    moves = [
        (2, 7),
        (22, 23),
        (7, 12),
        (24, 19),
        (12, 11),
        (19, 18),
        (4, 9),
        (20, 21),
        (11, 16),
        (18, 17),
        (9, 14),
    ]
    for i, (origin, destination) in enumerate(moves):
        team = "Verde" if i % 2 == 0 else "Amarelo"
        active = page.locator(f".ce-team-{i % 2}.ce-current")
        assert active.locator(".ce-turn-badge").inner_text() == "Vez"
        assert page.locator("#ce-turn").inner_text() == f"Vez do Time {team}"
        activate(f'[data-ce-cell="{origin}"]')
        activate(f'[data-ce-cell="{destination}"]')
        activate(f'[data-ce-cell="{destination}"]')
        page.locator(f'[data-ce-cell="{origin}"].ce-latest-barrier').wait_for()
    assert page.locator(".ce-team-card.ce-current").count() == 0
    assert page.locator("#ce-turn").inner_text() == "Time Verde venceu!"
    assert page.locator("#ce-rematch").inner_text() == "Revanche"
    assert "Time Amarelo começa." in page.locator("#ce-rematch-note").inner_text()
    assert page.locator("#ce-retry").inner_text() == "Repetir abertura"
    assert page.locator("#ce-new-result").inner_text() == "Trocar configuração"
    before = page.evaluate("JSON.parse(localStorage.getItem('intuicao.cerco.v1'))")
    activate("#ce-rematch")
    after = page.evaluate("JSON.parse(localStorage.getItem('intuicao.cerco.v1'))")
    assert after["matchId"] != before["matchId"]
    assert after["config"] == before["config"]
    assert after["state"].get("mapId") == before["state"].get("mapId")
    assert after["state"]["starter"] == 1 and after["state"]["turn"] == 0
    assert page.locator("#ce-turn").inner_text() == "Vez do Time Amarelo"
    assert page.locator("#ce-board .ce-barrier").count() == 0
    assert page.locator("#ce-selection-title").count() == 0
    assert page.locator("#ce-rules-sidebar").is_hidden()
    assert page.locator("#ce-title").evaluate("(heading) => heading === document.activeElement")
    activate('[data-ce-cell="20"]')
    activate('[data-ce-cell="15"]')
    activate('[data-ce-cell="15"]')
    page.locator('[data-ce-cell="20"].ce-latest-barrier').wait_for()
    assert page.locator("#ce-turn").inner_text() == "Vez do Time Verde"
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def check_foz_ignored_action(page, base, width):
    page.goto(urljoin(base, "?game=foz"))
    page.locator(".logic-level:visible").first.click()
    board = page.locator("#lg-board")
    board.wait_for()
    fixed = board.locator('[data-cell][aria-disabled="true"]')
    if width < 500:
        # O alvo fixo conta como aria-disabled, mas o toque mostra orientação.
        fixed.locator(".foz-focus").tap(force=True)
    else:
        fixed.focus()
        page.keyboard.press("Enter")
    feedback = page.locator("#lg-feedback")
    assert "foz 0 é fixa" in feedback.inner_text()
    assert page.locator("#lg-undo").is_disabled()

    # A direção inexistente não é mais uma opção de interface: o ciclo visita
    # somente os canais reais e volta ao vazio, sem alterar a foz fixa.
    assert page.locator("#lg-tools button").count() == 0
    data = page.evaluate(
        """async () => {
      const {CAMPAIGN} = await import(new URL('logica/games/foz/campaign.mjs', document.baseURI));
      const {neighborsFor} = await import(new URL('logica/games/foz/engine.mjs', document.baseURI));
      const level = CAMPAIGN[0];
      const index = [...Array(level.width * level.height).keys()].find(i => i !== level.root && neighborsFor(level,i).length);
      return {index, neighbors:neighborsFor(level,index),width:level.width};
    }"""
    )
    cell = board.locator(f'[data-cell="{data["index"]}"]')
    original = cell.get_attribute("aria-label")
    for neighbor in data["neighbors"]:
        if width < 500:
            cell.locator(".foz-focus").tap()
        else:
            cell.focus()
            page.keyboard.press("Enter")
        coord = chr(65 + neighbor % data["width"]) + str(neighbor // data["width"] + 1)
        assert f"Seta para {coord}." in cell.get_attribute("aria-label")
    cell.locator(".foz-focus").click()
    assert cell.get_attribute("aria-label") == original
    assert feedback.inner_text() == ""
    assert page.locator("#lg-undo").is_enabled()


def check_versus_turn_announcement(page, base, width):
    page.goto(urljoin(base, "?game=quinhao"))
    page.locator("#nv-start:visible").wait_for()
    # Gere um replay legal com o motor publicado, sem depender de dados de jogadores.
    expected = page.evaluate(
        """async () => {
        const url = (name) => new URL(name, document.baseURI);
        const {loadVersusGame} = await import(url('versus/metadata.mjs'));
        const {createSession, currentState, applySessionMove, serializeSession} =
          await import(url('versus/session.mjs'));
        const {gamePlayerName} = await import(url('versus/player-identities.mjs'));
        const {engine} = await loadVersusGame('quinhao');
        const config = {mode: 'local', difficulty: 'intermediate', mascots: ['capivara', 'tucano']};
        let session = createSession(engine, config);
        for (let i = 0; i < 16; i++) {
          const move = engine.getLegalMoves(currentState(session))[0];
          const next = applySessionMove(engine, session, move);
          const result = currentState(next).result;
          if (result) {
            localStorage.setItem('intuicao.versus.v1', JSON.stringify({
              version: 1, games: {quinhao: serializeSession(session, config)}
            }));
            const label = result.winner === null ? 'Empate.' : gamePlayerName('quinhao', result.winner) + ' venceu.';
            return {label, basket: move.basket};
          }
          session = next;
        }
        throw new Error('Replay de Quinhão não chegou ao fim.');
      }"""
    )
    page.reload()
    page.locator('[data-shell-action="resume"]').click()
    turn = page.locator("#nv-turn-announcement")
    assert turn.get_attribute("aria-live") == "polite"
    assert turn.evaluate("(node) => getComputedStyle(node).display !== 'none'")
    turn.evaluate(
        """(node) => {
        window.turnMutations = 0;
        new MutationObserver(() => window.turnMutations++)
          .observe(node, {childList: true, characterData: true, subtree: true});
      }"""
    )
    # No celular, o anel substitui a lista de cestos da versão de computador.
    selector = ".quinhao-basket" if width < 500 else ".quinhao-choice"
    action = f'{{"type":"basket","basket":{expected["basket"]}}}'
    choice = page.locator(f"#nv-board {selector}[data-action='{action}']:visible")
    if width < 500:
        choice.tap()
    else:
        choice.focus()
        page.keyboard.press("Enter")
    assert page.locator("#nv-confirm,#nv-cancel").count() == 0
    assert page.evaluate("window.turnMutations") == 0
    confirm = choice
    if width < 500:
        confirm.tap()
    else:
        confirm.focus()
        page.keyboard.press("Enter")
    assert turn.inner_text() == "Partida encerrada. " + expected["label"]
    assert page.evaluate("window.turnMutations") == 1
    assert page.locator("#nv-result .versus-victory").get_attribute("role") == "group"


def check_foz_tab_stop(page, base):
    page.goto(urljoin(base, "?game=foz"))
    page.locator(".logic-level:visible").first.click()
    board = page.locator("#lg-board")
    board.wait_for()
    tab_stop = board.locator('[data-cell][tabindex="0"]')
    assert tab_stop.count() == 1
    first = tab_stop.get_attribute("data-cell")
    board.focus()
    page.keyboard.press("Tab")
    assert tab_stop.evaluate("(cell) => document.activeElement === cell")
    page.keyboard.press("ArrowRight")
    assert tab_stop.get_attribute("data-cell") != first
    assert tab_stop.evaluate("(cell) => document.activeElement === cell")
    page.keyboard.press("End")
    last = tab_stop.get_attribute("data-cell")
    assert last != first
    assert tab_stop.evaluate("(cell) => document.activeElement === cell")
    page.keyboard.press("Enter")
    assert page.locator("#lg-undo").is_enabled()
    assert tab_stop.get_attribute("data-cell") == last
    assert tab_stop.evaluate("(cell) => document.activeElement === cell")
    page.keyboard.press("Control+z")
    assert page.locator("#lg-undo").is_disabled()
    assert tab_stop.evaluate("(cell) => document.activeElement === cell")
    page.keyboard.press("Tab")
    assert not board.evaluate("(board) => board.contains(document.activeElement)")
    page.keyboard.press("Shift+Tab")
    assert tab_stop.evaluate("(cell) => document.activeElement === cell")
    page.keyboard.press("Home")
    assert tab_stop.get_attribute("data-cell") == first


def check_rules_example_motion(page, base, width):
    page.emulate_media(reduced_motion="no-preference")
    page.goto(urljoin(base, "?game=cerco"))

    def open_selection_rules():
        if page.locator('script[src="v5-selection.mjs"]').count():
            disclosure = page.locator(".level-screen:visible .v5-rule-header").first
            disclosure.wait_for()
            if disclosure.get_attribute("aria-expanded") == "false":
                disclosure.click()
            assert disclosure.get_attribute("aria-expanded") == "true"
        page.locator(".rules-preview:visible").first.wait_for()

    open_selection_rules()
    example = page.locator(".rules-preview:visible").first
    marker = example.locator(".rp-tap").first
    example.scroll_into_view_if_needed()
    page.wait_for_function(
        "() => document.querySelector('.rules-preview.rp-playing .rp-tap')?.getAnimations().length > 0"
    )

    def activate(control, key="Enter"):
        if width < 500:
            control.tap()
        else:
            control.focus()
            page.keyboard.press(key)

    settings = page.locator("#preferences-open")
    reduce = page.locator("#motion-reduce")
    activate(settings)
    assert not reduce.is_checked()
    activate(reduce, "Space")
    assert reduce.is_checked()
    assert "exemplos" in page.locator("#motion-description").inner_text()
    activate(page.locator("[data-preferences-close]"))
    example.locator(".rp-reduced-note").wait_for()
    assert marker.evaluate("(el) => getComputedStyle(el).animationName") == "none"

    page.reload()
    open_selection_rules()
    example.locator(".rp-reduced-note").wait_for()
    activate(settings)
    assert reduce.is_checked()
    activate(reduce, "Space")
    assert not reduce.is_checked()
    activate(page.locator("[data-preferences-close]"))
    example.locator(".rp-reduced-note").wait_for(state="hidden")

    page.emulate_media(reduced_motion="reduce")
    example.locator(".rp-reduced-note").wait_for()
    activate(settings)
    assert reduce.is_disabled() and reduce.is_checked()
    assert "aparelho" in page.locator("#motion-description").inner_text()


def check_light_result_announcements(page, base, width):
    page.emulate_media(reduced_motion="no-preference")
    page.goto(urljoin(base, "?game=light"))
    page.locator("#light-first-phase").click()
    page.locator("#feedback").evaluate(
        """(feedback) => {
        window.resultAnnouncements = [];
        const observer = new MutationObserver((records) => {
            records.forEach(() => window.resultAnnouncements.push(feedback.textContent));
        });
        observer.observe(feedback, { childList: true });
    }"""
    )
    fire = page.get_by_role("button", name="Disparar raios", exact=True)
    if width < 500:
        fire.tap()
    else:
        fire.press("Enter")
    page.wait_for_function(
        "() => document.querySelector('#light-first-phase-guide').dataset.step === 'result'"
    )
    announcements = page.evaluate("() => window.resultAnnouncements")
    assert len(announcements) == 2, announcements
    assert announcements[0].startswith("Aguarde a luz")
    assert announcements[1].startswith("Ainda não.")


def check_light_reduced_motion(page, base, width, *, system):
    page.emulate_media(reduced_motion="reduce" if system else "no-preference")

    def activate(control, key="Enter"):
        if width < 500:
            control.tap()
        else:
            control.press(key)

    page.goto(urljoin(base, "?game=light"))
    activate(page.locator("#light-first-phase"))
    if not system:
        activate(page.locator("#preferences-open"))
        activate(page.locator("#motion-reduce"), "Space")
        activate(page.locator("[data-preferences-close]"))

    scene = page.locator("#scene")
    scene.evaluate(
        """(scene) => {
        window.lightBusyTransitions = [];
        new MutationObserver(records => window.lightBusyTransitions.push(
            ...records.map(record => record.oldValue)
        )).observe(scene, { attributes: true, attributeFilter: ['aria-busy'], attributeOldValue: true });
    }"""
    )
    activate(page.get_by_role("button", name="Disparar raios", exact=True))
    assert page.locator("#light-first-phase-guide").get_attribute("data-step") == "result"
    assert scene.get_attribute("aria-busy") == "false"
    assert "true" not in page.evaluate("() => window.lightBusyTransitions")
    assert scene.locator("[data-ray]").count() > 0
    assert page.locator("#feedback").inner_text().startswith("Ainda não.")


def check_light_shot_audio(page, base, width):
    page.emulate_media(reduced_motion="reduce")
    # Valida quando o app pede áudio, não sintetiza nem mede o volume do dispositivo.
    page.add_init_script(
        """(() => {
        window.shotAudioProbe = { contexts: 0, tones: 0 };
        const param = { setValueAtTime() {}, linearRampToValueAtTime() {},
                        exponentialRampToValueAtTime() {} };
        window.AudioContext = class {
            state = 'running';
            currentTime = 0;
            constructor() { window.shotAudioProbe.contexts++; }
            createOscillator() {
                return { frequency: param, connect() {}, disconnect() {}, stop() {},
                         start() { window.shotAudioProbe.tones++; } };
            }
            createGain() { return { gain: param, connect() {}, disconnect() {} }; }
        };
    })()"""
    )

    def activate(control, key="Enter"):
        if width < 500:
            control.tap()
        else:
            control.press(key)

    def probe(contexts, tones):
        assert page.evaluate("() => window.shotAudioProbe") == {
            "contexts": contexts,
            "tones": tones,
        }

    page.goto(urljoin(base, "?game=light"))
    activate(page.locator("#light-first-phase"))
    fire = page.get_by_role("button", name="Disparar raios", exact=True)
    mirror = page.locator("#scene").get_by_role("button", name="Espelho", exact=False).first
    settings = page.locator("#preferences-open")
    audio = page.locator("#shot-audio")
    close = page.locator("[data-preferences-close]")
    activate(fire)
    probe(0, 0)
    activate(settings)
    assert not audio.is_checked()
    activate(audio, "Space")
    assert audio.is_checked()
    activate(close)
    mirror.press("ArrowRight")
    probe(0, 0)
    activate(fire)
    probe(1, 1)

    page.reload()
    fire.wait_for()
    probe(0, 0)
    activate(settings)
    assert audio.is_checked()
    activate(audio, "Space")
    assert not audio.is_checked()
    activate(close)
    activate(fire)
    probe(0, 0)


def check_cerco_custom_game(page, base, width):
    page.goto(urljoin(base, "?game=cerco"))
    toggle = page.locator("#ce-customize-toggle")
    if width < 500:
        toggle.tap()
    else:
        toggle.focus()
        page.keyboard.press("Enter")
    page.locator('[data-vs-map="lago"]').click()
    page.locator("#ce-mode").select_option("training")
    page.locator("#ce-start").click()
    page.locator("#ce-board").wait_for()
    assert "Lago" in page.locator(".ce-active-map").inner_text()
    assert page.locator("#ce-hint").is_visible()
    page.once("dialog", lambda dialog: dialog.accept())
    page.locator("#ce-new").click()
    toggle.wait_for()
    assert page.locator("#ce-customize").evaluate("(details) => details.open")
    assert toggle.evaluate("(el) => document.activeElement === el")
    assert page.locator('[data-vs-map="lago"]').get_attribute("aria-pressed") == "true"
    assert page.locator("#ce-mode").input_value() == "training"
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def check_elo_first_phase_guide(page, base, width):
    page.emulate_media(reduced_motion="no-preference")
    page.goto(urljoin(base, "?game=elo"))
    page.locator("[data-new-level='0']:visible").click()
    status = page.locator("#c-status.elo-first-phase-status")
    points = page.locator("[data-tool='value']")
    discard = page.locator("[data-tool='pencil']")
    first = page.locator("#c-board [data-cell='0']")
    second = page.locator("#c-board [data-cell='22']")
    assert status.is_visible() and "2/4 regiões com ponto · 0 ligações" in status.inner_text()
    assert points.get_attribute("aria-pressed") == "true"
    board = page.locator("#c-board.board-elo")
    assert board.locator(".is-region-label").count() == 4
    assert board.locator(".elo-token-fixed").count() == 2
    assert board.locator(".elo-token-player").count() == 0
    if width < 500:
        discard.tap()
        first.tap()
    else:
        discard.press("Enter")
        assert discard.evaluate("(button) => document.activeElement === button")
        first.press("Enter")
    assert discard.get_attribute("aria-pressed") == "true"
    assert "2/4 regiões com ponto" in status.inner_text()
    assert first.locator(".discarded").is_visible()
    points.click()
    first.click()
    assert "3/4 regiões com ponto · 2 ligações" in status.inner_text()
    assert first.locator(".elo-token-player").is_visible()
    links = board.locator(".elo-edge-enter")
    assert links.count() == 2
    assert (
        links.first.evaluate("(line) => getComputedStyle(line).animationName") == "elo-link-enter"
    )
    old_links = links.evaluate_all("(lines) => lines.map(line => line.dataset.eloLink)")
    page.emulate_media(reduced_motion="reduce")
    second.click()
    for link in old_links:
        assert "elo-edge-enter" not in board.locator(f"[data-elo-link='{link}']").get_attribute(
            "class"
        )
    assert board.locator(".elo-edge-enter").count() == 2
    assert (
        board.locator(".elo-edge-enter").first.evaluate(
            "(line) => getComputedStyle(line).animationName"
        )
        == "none"
    )
    assert "Confirmar resposta" in status.inner_text()
    page.locator("#c-confirm").click()
    assert "Correto!" in status.inner_text()


def check_elo_dense_board(page, base, path, width):
    page.goto(urljoin(base, "?game=elo"))
    page.locator("[data-new-level='79']:visible").click()
    board = page.locator("#c-board.board-elo")
    assert board.is_visible()
    labels = board.locator(".is-region-label")
    assert labels.count() > 4
    assert (
        board.locator(".elo-forbidden, .elo-exclusive, .elo-passage, .elo-board-label").count() > 0
    )
    assert labels.first.evaluate("(label) => getComputedStyle(label).visibility") == "visible"
    assert (
        board.locator(".elo-region-top").first.evaluate(
            "(cell) => getComputedStyle(cell).borderTopWidth"
        )
        == "2px"
    )
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    capture(page, path / f"elo-denso-{width}.png")


def check_light_resume(page, base, width):
    # Selecione uma fase que não seja a primeira e altere um espelho real.
    page.goto(urljoin(base, "?game=light"))
    phase = page.locator(".level-tile:visible").nth(1)
    if width < 500:
        phase.tap()
    else:
        phase.click()
    scene = page.locator("#scene")
    mirror = scene.get_by_role("button", name="Espelho", exact=False).first
    before = mirror.get_attribute("aria-label")
    mirror.press("ArrowRight")
    after = mirror.get_attribute("aria-label")
    assert after != before
    direct = page.url
    assert "fase=" in direct
    page.reload()
    assert mirror.get_attribute("aria-label") == after
    page.locator("#category-back").click()
    resume = page.get_by_role("link", name="Continuar Reflexos", exact=False)
    assert resume.is_visible()
    if width < 500:
        resume.tap()
    else:
        resume.focus()
        page.keyboard.press("Enter")
    # A navegação nativa do link pode começar depois do fim do evento de teclado/toque.
    page.wait_for_url(lambda url: url == direct)
    assert mirror.get_attribute("aria-label") == after
    page.go_back()
    resume.wait_for()
    page.goto(urljoin(base, "?game=light&fase=nao-existe"))
    page.locator(".level-tile:visible").first.wait_for()
    assert "fase=" not in page.url


def check_light_daily(page, base, width):
    page.goto(base)
    entry = page.get_by_role("link", name="Desafio de hoje")
    href = entry.get_attribute("href")
    assert "fase=" in href and "dia=" in href
    direct = urljoin(base, href)
    if width < 500:
        entry.tap()
    else:
        entry.focus()
        page.keyboard.press("Enter")
    page.wait_for_url(lambda url: url == direct)
    marker = page.locator("#stage-label")
    page.wait_for_function(
        "document.querySelector('#stage-label').textContent.includes('Desafio diário')"
    )
    assert "Desafio diário" in marker.text_content()
    board = page.locator("#scene")
    mirror = board.get_by_role("button", name="Espelho", exact=False).first
    before = mirror.get_attribute("aria-label")
    mirror.press("ArrowRight")
    changed = mirror.get_attribute("aria-label")
    assert changed != before
    page.reload()
    assert "Desafio diário" in marker.text_content()
    assert mirror.get_attribute("aria-label") == changed
    # Um URL que não corresponde à data ainda abre a fase, mas sem o selo diário.
    page.goto(direct.split("&dia=")[0] + "&dia=2026-02-30")
    mirror.wait_for()
    assert "Desafio diário" not in marker.text_content()
    assert "dia=" not in page.url
    page.goto(direct)
    page.locator("#back-selection").click()
    assert "fase=" not in page.url and "dia=" not in page.url


def check_light_share(page, base, width):
    page.goto(base)
    daily = page.get_by_role("link", name="Desafio de hoje")
    direct = urljoin(base, daily.get_attribute("href"))
    page.goto(direct + "&mesa=recent#local")
    mirror = page.locator("#scene").get_by_role("button", name="Espelho", exact=False).first
    original = mirror.get_attribute("aria-label")
    mirror.press("ArrowRight")
    assert mirror.get_attribute("aria-label") != original
    # O link de compartilhamento continua o mesmo; o acesso agora é pelo menu.
    assert page.locator("#light-phase-copy").is_hidden()
    open_more_options(page, width)
    copy = page.get_by_role("button", name="Copiar link da fase")
    assert copy.bounding_box()["height"] >= 44

    def activate():
        if width < 500:
            copy.tap()
        else:
            copy.focus()
            page.keyboard.press("Enter")

    # Controle o resultado da API de clipboard sem depender de permissões do runner.
    page.evaluate(
        """() => Object.defineProperty(navigator, 'clipboard', {
      configurable: true, value: {writeText: async value => { window.copiedPhase = value; }}
    })"""
    )
    activate()
    page.get_by_text("Link da fase copiado.", exact=True).wait_for()
    assert page.evaluate("window.copiedPhase") == direct
    page.evaluate(
        """() => Object.defineProperty(navigator, 'clipboard', {
      configurable: true, value: {writeText: async () => { throw Error('bloqueado'); }}
    })"""
    )
    activate()
    page.get_by_label("Endereço da fase").wait_for()
    assert page.get_by_label("Endereço da fase").input_value() == direct
    assert page.evaluate("document.activeElement.id") == "light-phase-address"
    recipient = new_context(page.context.browser, width, 900 if width >= 500 else 844)
    try:
        other = recipient.new_page()
        other.goto(direct)
        other.locator("#scene").get_by_role("button", name="Espelho", exact=False).first.wait_for()
        assert (
            other.locator("#scene")
            .get_by_role("button", name="Espelho", exact=False)
            .first.get_attribute("aria-label")
            == original
        )
        assert "Desafio diário" in other.locator("#stage-label").text_content()
    finally:
        recipient.close()
    page.locator("#free").click()
    assert copy.is_hidden()


def check_catalog_cards(page, base, width, output):
    page.goto(base)
    ids = ", ".join(
        f"#main > .games > button:is({selector})"
        for selector in (
            "[data-game],[data-collection],[data-logic],[data-versus]",
            "[data-sintonia],[data-repasse],[data-orbita],[data-broto],[data-cerco]",
        )
    )
    cards = page.locator(ids)
    assert cards.count() == len(SCREENS)
    assert cards.locator(".game-nav-icon").count() == len(SCREENS)
    assert cards.locator("img, .game-card-mode, button, a").count() == 0
    assert not page.evaluate(
        "performance.getEntriesByType('resource').some(entry => entry.name.includes('/assets/tabuleiros/'))"
    )
    rules = page.locator('#main > .games > [data-info-game="light"]')
    star = page.get_by_role("button", name="Favorito: Reflexos", exact=True)
    card = page.locator('[data-game="light"]')
    opening_url = page.url
    card.scroll_into_view_if_needed()
    assert star.bounding_box()["width"] == 44 and star.bounding_box()["height"] == 44
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.locator("#category-title").evaluate("(title) => title.scrollIntoView()")
    page.mouse.move(0, 0)
    page.screenshot(path=output / "catalogo-cartoes.png", animations="disabled")
    if width < 500:
        star.tap()
    else:
        card.focus()
        page.keyboard.press("Tab")
        assert star.evaluate("(button) => button === document.activeElement")
        page.keyboard.press("Space")
    assert star.get_attribute("aria-pressed") == "true"
    assert page.url == opening_url
    if width < 500:
        assert rules.is_hidden()
    else:
        assert rules.is_visible()
        assert rules.inner_text() == "i"
        assert rules.get_attribute("aria-label") == "Informações sobre Reflexos"
        assert star.bounding_box()["y"] + 44 <= rules.bounding_box()["y"]
        rules.click()
        page.get_by_role("dialog", name="Reflexos").wait_for()
        page.keyboard.press("Escape")
        assert rules.evaluate("(button) => button === document.activeElement")
    page.get_by_role("button", name="Minha mesa").click()
    assert page.locator("#library-visible-count").inner_text() == "1 jogo"
    star.click()
    assert page.locator("#library-visible-count").inner_text() == "0 jogos"
    assert page.locator("#favorites-edit").evaluate("(button) => button === document.activeElement")
    page.locator("[data-app-tab=jogos]").click()
    if width < 500:
        card.tap()
        page.locator(".level-tile:visible").first.wait_for()
        page.locator('#selection-title [data-info-game="light"]').wait_for()


def check_library_desk(page, base, width):
    page.goto(base)
    desk = page.get_by_role("button", name="Minha mesa")
    favorites = page.locator("#favorites-edit")
    assert not favorites.is_visible()
    if width < 500:
        desk.tap()
    else:
        desk.focus()
        desk.press("Enter")
    favorites.click()
    page.locator("#favorites-dialog label").filter(has_text="Reflexos").get_by_role(
        "checkbox"
    ).check()
    page.get_by_role("button", name="Concluir").click()
    assert page.locator("#library-visible-count").inner_text() == "1 jogo"
    page.locator('[data-game="light"]').click()
    page.locator(".level-tile:visible").first.wait_for()
    page.locator("#category-back").click()
    assert desk.get_attribute("aria-pressed") == "true"
    assert page.locator('[data-game="light"]').evaluate("(card) => card === document.activeElement")
    page.get_by_role("button", name="Recentes").click()
    assert page.locator('[data-game="light"]').is_visible()
    page.locator("[data-app-tab=jogos]").click()
    assert not favorites.is_visible()
    assert page.locator("#library-visible-count").inner_text() == "15 jogos"
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    card = page.locator('[data-logic="renovo"]')
    card.scroll_into_view_if_needed()
    before = page.evaluate("scrollY")
    card.click()
    page.locator("#category-back").click()
    page.wait_for_function("(y) => Math.abs(scrollY - y) < 3", arg=before)
    assert page.locator("[data-app-tab=jogos]").get_attribute("aria-current") == "page"
    assert page.locator(".game-section-title:visible").count() == 3


def wait_for_full_catalog(page):
    # Após um redirecionamento estático, a grade pode aparecer antes de
    # decoração e roteamento. Aguarde o estado final, não apenas o container.
    page.wait_for_function(
        """()=>document.body.dataset.mainPage==='jogos'
      && document.querySelector('[data-app-tab=jogos][aria-current=page]')
      && !new URL(location.href).searchParams.has('category')
      && [...document.querySelectorAll('.games .has-game-nav-icon')]
         .filter(card=>card.getClientRects().length).length===15"""
    )
    assert page.locator(".games .has-game-nav-icon:visible").count() == 15
    assert "category=" not in page.url


def check_cached_public_session(page, base, out):
    """Confere de verdade o cache offline na sessão principal já instalada."""
    page.goto(urljoin(base, "?app=1"), wait_until="domcontentloaded")
    # O mesmo contexto já abriu a biblioteca e os quinze jogos; não iniciamos
    # outro worker que teria de baixar novamente centenas de arquivos.
    page.wait_for_function("navigator.serviceWorker.controller !== null", timeout=120000)
    page.wait_for_function(
        "document.querySelector('#app-offline-status')?.textContent.includes('preparados')",
        timeout=120000,
    )
    page.context.set_offline(True)
    try:
        page.reload(wait_until="domcontentloaded")
        assert page.evaluate("navigator.onLine") is False
        wait_for_full_catalog(page)
        page.locator("#main>.games [data-game='cut']").click()
        page.locator(".level-tile:visible").first.click()
        page.locator("#scene:visible").wait_for()
        capture(page, out / "partida-offline.png")
    finally:
        page.context.set_offline(False)
    print("PWA da sessão principal: catálogo e uma partida abriram offline.", flush=True)


def check_site(browser, base, out, label):
    origin = urlsplit(base).netloc
    errors = []
    for width, height in [(1280, 900), (390, 844)]:
        path = out / label / str(width)
        path.mkdir(parents=True, exist_ok=True)
        with new_context(
            browser, width, height, service_workers="allow" if label == "pages" else "block"
        ) as context:
            page = context.new_page()
            page.set_default_timeout(12000)
            page.clock.set_fixed_time("2026-11-16T12:00:00Z")
            page.on("pageerror", lambda exc: errors.append(str(exc)))

            def response(r):
                if urlsplit(r.url).netloc == origin and r.status >= 400:
                    errors.append(f"{r.status} {r.url}")

            page.on("response", response)
            page.on(
                "requestfailed",
                lambda req: (
                    errors.append(f"{req.failure} {req.url}")
                    if req.failure != "net::ERR_ABORTED"
                    else None
                ),
            )
            if label == "pages":
                # Uma instalação antiga pode ter preferências clássicas persistidas.
                context.add_init_script(
                    """for (const game of ['pacto','sintonia','repasse'])
                    localStorage.setItem('intuicao.visual.'+game+'.v1', 'classic');
                    localStorage.setItem('intuicao:refugio:skin:v1', 'normal');"""
                )
                # Na cópia de teste, desligue a origem antiga. No site real, observe
                # as requisições sem interceptar: interceptação desativa o cache HTTP.
                if urlsplit(base).hostname == "127.0.0.1":
                    context.route("**/*.chatgpt.site/**", lambda route: route.abort())
                page.on(
                    "request",
                    lambda req: (
                        errors.append(f"Dependência do Sites: {req.url}")
                        if (urlsplit(req.url).hostname or "").endswith(".chatgpt.site")
                        else None
                    ),
                )
            page.goto(base)
            page.locator("#preferences-open").wait_for()
            ids = page.evaluate(
                """async () => (await import(new URL('game-catalog.mjs', document.baseURI))).ACTIVE_GAME_IDS"""
            )
            if label == "pages":
                assert set(ids) == set(SCREENS), f"Atualize a matriz de jogos: {ids}"
            else:
                # A edição de referência ainda pode expor campanhas arquivadas.
                ids = [game for game in ids if game in SCREENS]
            capture(page, path / "biblioteca.png")
            feature = page.locator("#library-feature")
            assert feature.is_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            play = feature.get_by_role("link", name="Jogar Reflexos")
            if width < 500:
                play.tap()
            else:
                play.focus()
                page.keyboard.press("Enter")
            page.locator(".level-tile:visible").first.wait_for()
            assert not feature.is_visible()
            page.go_back()
            feature.wait_for()
            for game in ids:
                print(f"{label} {width} {game}", flush=True)
                page.goto(urljoin(base, "?game=" + game))
                start, board = SCREENS[game]
                button = page.locator(start + ":visible").first
                button.wait_for()
                if label == "pages":
                    assert (
                        page.locator(".game-appearance-control, .refugio-skin-picker").count() == 0
                    )
                capture(page, path / f"{game}-selecao.png")
                button.click()
                page.locator(board).wait_for()
                if label == "pages":
                    # A aparência atual é única; opções históricas não podem reaparecer.
                    assert (
                        page.locator(".game-appearance-control, .refugio-skin-picker").count() == 0
                    )
                    assert page.get_by_role("combobox", name="Visual do jogo").count() == 0
                    if game in {"pacto", "sintonia", "repasse"}:
                        selector = "#collection" if game == "pacto" else "#" + game
                        assert (
                            page.locator(selector).get_attribute("data-game-appearance")
                            == "updated"
                        )
                        assert (
                            page.evaluate(
                                "(game) => localStorage.getItem('intuicao.visual.'+game+'.v1')",
                                game,
                            )
                            == "classic"
                        )
                    if game == "refugio":
                        assert page.locator(".refugio-leaf-marker:visible").count() > 0
                        assert (
                            page.evaluate("localStorage.getItem('intuicao:refugio:skin:v1')")
                            == "normal"
                        )
                table_objective = page.locator(".table-shell-objective:visible")
                if label == "pages":
                    table_objective.wait_for()
                    assert table_objective.inner_text().strip()
                    if width == 390 and game in {"desvio", "mosaico"}:
                        # Em janela baixa, o painel não disputa largura com o tabuleiro.
                        page.set_viewport_size({"width": 390, "height": 480})
                        try:
                            page.wait_for_function(
                                """() => {
                              const active = [...document.querySelectorAll(".table-shell-objective")]
                                .find(node => node.getClientRects().length);
                              const table = active?.parentElement;
                              const surface = table?.querySelector(".approved-play-surface");
                              const actions = table?.querySelector(".approved-action-panel");
                              if (!surface || !actions) return false;
                              const board = surface.getBoundingClientRect();
                              const panel = actions.getBoundingClientRect();
                              return board.width >= 300 && panel.top >= board.bottom && panel.width >= 300;
                            }"""
                            )
                        finally:
                            page.set_viewport_size({"width": width, "height": height})
                if game == "light":
                    # O título editorial segue o sistema compartilhado, fora do tabuleiro.
                    title = page.locator(
                        ".approved-game-heading .approved-game-title:visible"
                    ).first
                    title.wait_for()
                    if page.locator('link[href="v11-play-header.css"]').count():
                        # Cabeçalho claro aprovado: título verde sobre papel creme.
                        assert (
                            title.evaluate("(el) => getComputedStyle(el).color")
                            == "rgb(40, 75, 54)"
                        )
                        assert (
                            title.evaluate(
                                "(el) => getComputedStyle(el.closest('.approved-game-heading')).backgroundColor"
                            )
                            == "rgb(255, 253, 245)"
                        )
                    else:
                        # Revisões anteriores mantêm o contrato de título branco.
                        assert (
                            title.evaluate("(el) => getComputedStyle(el).color")
                            == "rgb(255, 253, 245)"
                        )
                if game == "desvio":
                    selected = page.locator("#c-board .grid-cell.legal").first
                    selected.click()
                    assert page.locator("#c-board .grid-cell.preview").count() == 1
                    assert page.locator("#c-confirm").count() == 0
                    page.locator("#c-board .grid-cell.preview").click()
                    lane = page.locator("#c-board .desvio-legal-row, #c-board .desvio-legal-col")
                    assert lane.count() > 0
                    assert lane.count() == page.locator("#c-board .grid-cell.legal").count()
                    assert lane.first.evaluate(
                        "(tile) => getComputedStyle(tile).backgroundImage"
                    ).startswith("linear-gradient")
                if game == "foz":
                    channel = page.locator(".foz-water-channel path").last
                    assert channel.get_attribute("stroke-width") == "8"
                if game == "refugio":
                    assert (
                        page.locator(".refugio-board pattern").first.get_attribute("width") == "10"
                    )
                    assert (
                        page.locator(".refugio-board pattern path").first.get_attribute(
                            "stroke-opacity"
                        )
                        == ".64"
                    )
                if game == "renovo":
                    first_frame = page.locator("#lg-board g[data-cell] > rect").first
                    assert first_frame.get_attribute("stroke") == "#c6d1c5"
                capture(page, path / f"{game}-jogo.png")
                if game == "broto":
                    assert page.locator("#b-confirm,#b-cancel").count() == 0
                    chosen = page.locator("[data-b-cell]:enabled").first
                    cell = chosen.get_attribute("data-b-cell")
                    chosen.click()
                    page.locator(f'[data-b-cell="{cell}"]').click()
                    page.reload()
                    page.locator("#b-resume").click()
                    page.locator("#b-board").wait_for()
                page.locator("#category-back").click()
                page.locator("#main>.games:visible").wait_for()
            if label == "pages":
                check_light_first_phase(page, base, width)
                # O guia precisa começar sem uma tentativa salva.
                with new_context(browser, width, height) as tutorial:
                    check_light_first_phase_guide(tutorial.new_page(), base, width)
                with new_context(browser, width, height) as cerco:
                    check_cerco_quick_start(cerco.new_page(), base, width)
                with new_context(browser, width, height) as cerco:
                    check_cerco_latest_barrier(cerco.new_page(), base, width)
                with new_context(browser, width, height) as cerco:
                    check_cerco_turn_until_result(cerco.new_page(), base, width)
                with new_context(browser, width, height) as cerco:
                    check_cerco_custom_game(cerco.new_page(), base, width)
                with new_context(browser, width, height) as announcement:
                    check_light_result_announcements(announcement.new_page(), base, width)
                with new_context(browser, width, height) as audio:
                    check_light_shot_audio(audio.new_page(), base, width)
                with diagnosed_scenario(
                    browser, base, width, height, "Cerco, exemplo e movimento reduzido"
                ) as motion:
                    check_rules_example_motion(motion, base, width)
                for system in (False, True):
                    name = "Reflexos, movimento reduzido " + ("do sistema" if system else "do site")
                    with diagnosed_scenario(browser, base, width, height, name) as scenario:
                        check_light_reduced_motion(scenario, base, width, system=system)
                with diagnosed_scenario(
                    browser, base, width, height, "Foz, ação ignorada"
                ) as scenario:
                    check_foz_ignored_action(scenario, base, width)
                with diagnosed_scenario(
                    browser, base, width, height, "Quinhão, anúncio de turno"
                ) as scenario:
                    check_versus_turn_announcement(scenario, base, width)
                if width >= 500:
                    with new_context(browser, width, height) as foz:
                        check_foz_tab_stop(foz.new_page(), base)
                check_light_resume(page, base, width)
                check_light_daily(page, base, width)
                # A matriz anterior já jogou; o remetente deve começar sem save.
                sender = new_context(browser, width, height)
                try:
                    sharing_page = sender.new_page()
                    sharing_page.clock.set_fixed_time("2026-11-16T12:00:00Z")
                    check_light_share(sharing_page, base, width)
                finally:
                    sender.close()
                check_catalog_cards(page, base, width, path)
                check_library_desk(page, base, width)
            if label == "pages":
                page.goto(urljoin(base, "?screen=achievements"))
                page.wait_for_url(base)
                page.locator("#library-feature").wait_for()
                assert (
                    page.locator(
                        "#achievements-open, #achievements-dialog, #achievements, .mission-notice"
                    ).count()
                    == 0
                )
                settings = page.get_by_role("button", name="Configurações")
                assert settings.is_visible()
                if width < 500:
                    settings.tap()
                else:
                    settings.focus()
                    page.keyboard.press("Enter")
                preferences = page.locator("#preferences-page")
                preferences.wait_for()
                assert "conquistas" not in preferences.inner_text().lower()
                assert preferences.locator("[data-skin-options]").count() == 0
                assert page.locator("#preferences-dialog[open]").count() == 0
                page.locator("[data-app-tab=jogos]").click()
            if label == "pages":
                # Nenhum atalho antigo deve reabrir uma campanha no catálogo oficial.
                for retired in ("elo", "prumo", "pulso", "mirante"):
                    for alias in (f"?game={retired}&fase=1", f"#game={retired}", f"{retired}/"):
                        page.goto(urljoin(base, alias))
                        page.locator("#main>.games:visible").wait_for()
                        wait_for_full_catalog(page)
                        assert (
                            page.locator(
                                f'[data-collection="{retired}"], [data-logic="{retired}"]'
                            ).count()
                            == 0
                        )
                        assert (
                            page.locator("#collection, #logic-games").filter(visible=True).count()
                            == 0
                        )
            if label == "pages" and width == 1280:
                for alias, category in [
                    ("trama", "versus"),
                    ("vertice", "versus"),
                    ("orbita", "logica"),
                    ("divisa", "logica"),
                    ("enlace", "versus"),
                    ("lastro", "versus"),
                    ("dobra", "versus"),
                    ("vazante", "versus"),
                ]:
                    page.goto(urljoin(base, alias + "/"))
                    page.locator("#main>.games:visible").wait_for()
                    wait_for_full_catalog(page)
                page.goto(base)
                page.locator('[data-game="light"]').click()
                page.locator(".level-tile:visible").first.wait_for()
                page.go_back()
                page.locator("#main>.games:visible").wait_for()
                page.go_forward()
                page.reload()
                page.locator(".level-tile:visible").first.wait_for()
            if label == "pages" and width < 500:
                check_cached_public_session(page, base, path)
    if errors:
        raise AssertionError("\n".join(sorted(set(errors))))


def backup_panel(page):
    page.locator("#preferences-open").click()
    page.locator(".progress-backup > summary").click()


def check_backup(browser, source, target):
    with TemporaryDirectory() as tmp, new_context(browser, 1280, 900) as before, new_context(
        browser, 1280, 900
    ) as after:
        old = before.new_page()
        new = after.new_page()
        old.goto(urljoin(source, "?game=broto"))
        old.locator("#b-start").click()
        chosen = old.locator("[data-b-cell]:enabled").first
        cell = chosen.get_attribute("data-b-cell")
        chosen.click()
        old.locator(f'[data-b-cell="{cell}"]').click()
        old.evaluate(
            """async () => {
          const { lightLevels } = await import(new URL('light-levels.mjs',document.baseURI));
          const { ACTION_MISSION_IDS } = await import(new URL('achievements/catalog.mjs',document.baseURI));
          const id = lightLevels[0].id;
          if (!id) throw Error('Fase sem identidade');
          localStorage.setItem('intuicao.campaign.light.progress.v1',JSON.stringify({version:1,completedIds:[id],lastLevelId:id}));
          localStorage.setItem('intuicao.missions.v1',JSON.stringify({version:1,unlocked:{[[...ACTION_MISSION_IDS][0]]:{unlockedAt:'2026-11-16T12:00:00Z'}}}));
          localStorage.setItem('intuicao.advanced-hidden','true');
        }"""
        )
        backup_panel(old)
        file = Path(tmp) / "controlado.json"
        with old.expect_download() as download:
            old.locator("[data-backup-export]").click()
        download.value.save_as(file)
        records = {row["key"]: row["raw"] for row in json.loads(file.read_text())["records"]}
        new.goto(target)
        backup_panel(new)
        new.locator("[data-backup-file]").set_input_files(file)
        preview = new.locator("[data-backup-preview]")
        preview.locator("li").first.wait_for()
        preview_text = preview.inner_text().lower()
        assert "registros históricos dos jogos" in preview_text
        assert "conquistas" not in preview_text
        assert new.locator("[data-backup-apply]").is_disabled()
        with new.expect_download() as recovery:
            new.locator("[data-backup-recovery]").click()
        recovery.value.save_as(Path(tmp) / "recuperacao.json")
        # Leia os bytes restaurados antes de o jogo atualizar o indicador da tela ativa.
        new.add_init_script("window.registrosAoCarregar = {...localStorage}")
        new.locator("[data-backup-confirm]").check()
        with new.expect_navigation():
            new.locator("[data-backup-apply]").click()
        for key, raw in records.items():
            assert new.evaluate("key => window.registrosAoCarregar[key]", key) == raw, key
        restored = new.evaluate("JSON.parse(localStorage.getItem('intuicao.broto.v1'))")
        original = json.loads(records["intuicao.broto.v1"])
        assert restored["state"] == original["state"] and restored["mode"] == original["mode"]
        assert "1 / 80" in new.locator('[data-game="light"]').inner_text()
        new.goto(urljoin(target, "?game=broto"))
        new.locator("#b-resume").click()
        new.locator("#b-board").wait_for()
        assert new.evaluate(
            """async () => {
          const {readMissionLedger}=await import(new URL('achievements/mission-store.mjs', document.baseURI));
          return Object.keys(readMissionLedger().unlocked).length > 0;
        }"""
        )
        print(
            f"Backup: {len(records)} registros conferidos após recarga; campanha, missão e duelo reconhecidos.",
            flush=True,
        )


def compare(out):
    from PIL import Image, ImageChops

    metrics = {}
    for ref in sorted((out / "referencia").rglob("*.png")):
        name = ref.relative_to(out / "referencia")
        with Image.open(ref) as a, Image.open(out / "pages" / name) as b:
            diff = ImageChops.difference(a.convert("RGB"), b.convert("RGB"))
            mask = diff.convert("L", matrix=(0.299, 0.587, 0.114, 0))
            histogram = mask.histogram()
            metrics[str(name)] = {
                "total": a.width * a.height,
                "acima_de_8": sum(histogram[9:]),
                "caixa": diff.getbbox(),
            }
    (out / "diferencas.json").write_text(json.dumps(metrics, indent=2))
    for name, result in sorted(metrics.items(), key=lambda item: -item[1]["acima_de_8"]):
        print(
            f'Imagem {name}: {result["acima_de_8"]}/{result["total"]} pixels com diferença de luminância > 8; caixa {result["caixa"]}'
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("evidencias", type=Path)
    parser.add_argument("--reference")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("CHROME_BIN", "/usr/bin/google-chrome")
        )
        if args.reference:
            check_site(browser, args.reference, args.evidencias, "referencia")
        measure_first_play(browser, args.site, args.evidencias)
        check_site(browser, args.site, args.evidencias, "pages")
        if args.reference:
            compare(args.evidencias)
        check_backup(browser, args.reference or args.site, args.site)
        browser.close()
