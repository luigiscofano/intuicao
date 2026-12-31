"""Exercita progresso real do catálogo em perfis descartáveis; nunca grava saves do proprietário."""

import json
import os
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from main_nav_browser import active, center, swipe

ROOT = Path(__file__).resolve().parents[2]


def fixture():
    return json.loads(
        subprocess.check_output(
            [
                "node",
                "--input-type=module",
                "-e",
                """
import { ACHIEVEMENT_GAMES, readCampaignProgress } from "./dist/achievements.mjs";
import { CONTENT_REVISION } from "./dist/sintonia/campaign.mjs";
const amounts={light:24,cut:13,pacto:18,sintonia:17,repasse:8,foz:28,refugio:7,renovo:4};
const archive={};const answers={};const logic={version:1,games:{}};
for(const game of ACHIEVEMENT_GAMES) {
  const ids=game.levels.slice(0,amounts[game.id]).map(level=>level.id);
  if(["light","cut","pacto"].includes(game.id)){
    for(const id of ids.filter((_,i)=>i%5===0))answers[game.id+":"+id]={failures:3,assisted:true};
    if(game.id==="pacto")archive["intuicao.collection.v1"]={version:1,sessions:{},completed:ids,events:[]};
    else archive["intuicao.campaign."+game.id+".progress.v1"]={version:1,completedIds:ids};
  }else if(["sintonia","repasse"].includes(game.id)){
    archive["intuicao."+game.id+".v1"]={version:1,contentRevision:CONTENT_REVISION,campaign:{completed:Object.fromEntries(ids.map((id,i)=>[id,{firstCompletedAt:"2026-12-29T00:00:00Z",assisted:i%5===0}]))}};
  }else{
    logic.games[game.id]={completed:Object.fromEntries(game.levels.slice(0,amounts[game.id]).map((level,i)=>[level.id,{version:level.version,completedAt:"2026-12-29T00:00:00Z",assisted:i%5===0}]))};
  }
}
archive["intuicao.answers.v1"]=answers;
archive["intuicao.logica.v1"]=logic;
archive["intuicao.daily-archive.v1"]={version:1,games:{light:{"2026-11-29":{challengeId:"fixture",completedAt:"2026-12-29T12:00:00Z"}},broto:{"2026-12-29":{challengeId:"fixture",completedAt:"2026-12-29T12:00:00Z"}}}};
console.log(JSON.stringify(archive));
""",
            ],
            cwd=ROOT,
            text=True,
        )
    )


def validate(page):
    progress = page.locator("#progress-page")
    assert progress.is_visible()
    assert page.locator("#main>.games").is_hidden()
    assert page.locator("#main>#preferences-page").is_hidden()
    assert progress.locator(".journey-number").inner_text() == "119 / 640", (
        progress.locator(".journey-number").inner_text(),
        progress.locator(".journey-game-info").all_inner_texts(),
    )
    assert progress.locator(".journey-game").count() == 8
    assert " ".join(progress.locator(".journey-daily b").inner_text().split()) == "2 concluídos"
    assert "2 de 15 jogos" in progress.locator(".journey-daily p").inner_text()
    assert progress.locator(".journey-ring").inner_text() == "18%"
    assert (
        page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        and page.evaluate("innerWidth") <= page.viewport_size["width"] + 1
    )
    assert page.locator(".app-dock button").count() == 5
    assert page.locator(".app-dock").evaluate(
        "d=>[...d.children].every(el=>{const b=el.getBoundingClientRect(),p=d.getBoundingClientRect();return b.width>=44&&b.height>=44&&b.left>=p.left-1&&b.right<=Math.min(innerWidth,p.right)+1&&el.scrollWidth<=el.clientWidth+1;})"
    )
    assert page.locator("#progress-page-title").get_attribute("tabindex") == "-1"


def run(browser, base, out):
    out.mkdir(parents=True, exist_ok=True)
    data = fixture()
    for width, height, mobile, app in [
        (320, 568, True, False),
        (390, 844, True, False),
        (1366, 900, False, False),
        (390, 844, True, True),
    ]:
        with browser.new_context(
            viewport={"width": width, "height": height},
            has_touch=mobile,
            is_mobile=mobile,
            device_scale_factor=1,
            reduced_motion="reduce",
        ) as context:
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            context.add_init_script(
                script="if(!sessionStorage.getItem('progress-qa-seeded')){for(const [key,value] of Object.entries("
                + json.dumps(data)
                + "))localStorage.setItem(key,JSON.stringify(value));sessionStorage.setItem('progress-qa-seeded','yes')}"
            )
            page.goto(base + ("?app=1" if app else ""), wait_until="domcontentloaded")
            active(page, "jogos")
            before = page.evaluate(
                "(keys)=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]))", list(data)
            )
            page.locator("[data-app-tab=progress]").click()
            active(page, "progress")
            validate(page)
            progress = page.locator("#progress-page")
            page.wait_for_function("document.fonts.status==='loaded'")
            page.screenshot(path=out / f"progress-{width}-{app}.png")
            button = progress.locator("[data-journey-toggle=foz]")
            button.click()
            assert button.get_attribute("aria-expanded") == "true"
            detail = progress.locator("#journey-detail-foz")
            assert detail.locator(".journey-tier").count() == 6
            assert detail.locator(".journey-tier-label strong").all_inner_texts() == [
                "15/15",
                "13/15",
                "0/15",
                "0/15",
                "0/15",
                "0/5",
            ]
            assert detail.locator(".journey-tiles>span").count() == 80
            detail.scroll_into_view_if_needed()
            page.screenshot(path=out / f"progress-detail-{width}-{app}.png")
            button.focus()
            page.keyboard.press("Enter")
            assert detail.is_hidden() and button.get_attribute("aria-expanded") == "false"
            page.locator("[data-app-tab=profile]").click()
            active(page, "profile")
            page.go_back()
            active(page, "progress")
            validate(page)
            page.go_forward()
            active(page, "profile")
            if mobile:
                cdp = context.new_cdp_session(page)
                x, y = center(page, "#v8-profile-home .v8-profile-intro")
                swipe(page, cdp, x, y, 110)
                active(page, "progress")
                x, y = center(page, "#progress-page .journey-intro")
                swipe(page, cdp, x, y, 110)
                active(page, "mesa")
                x, y = center(page, "#personal-v5 .v5-share-card h2")
                swipe(page, cdp, x, y, -110)
                active(page, "progress")
                x, y = center(page, "#progress-page .journey-intro")
                swipe(page, cdp, x, y, -110)
                active(page, "profile")
            page.locator("[data-app-tab=progress]").click()
            active(page, "progress")
            validate(page)
            assert (
                page.evaluate(
                    "(keys)=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]))",
                    list(data),
                )
                == before
            )
            # Abre a seleção legítima e retorna com histórico intacto. O aplicativo não cria fases.
            progress.locator("[data-journey-toggle=foz]").click()
            progress.get_by_role("link", name="Ver níveis").click()
            page.wait_for_function("new URL(location.href).searchParams.get('game')==='foz'")
            page.locator(".level-screen:visible").wait_for()
            page.go_back()
            active(page, "progress")
            validate(page)
            if app:
                page.wait_for_function("navigator.serviceWorker.controller!==null", timeout=120000)
                context.set_offline(True)
                page.goto(base + "?app=1&screen=progress", wait_until="domcontentloaded")
                active(page, "progress")
                validate(page)
                page.locator("[data-app-tab=profile]").click()
                active(page, "profile")
                page.locator("[data-app-tab=progress]").click()
                active(page, "progress")
            assert not errors, errors
            print("PASS progresso", width, app, flush=True)
    with browser.new_context(
        viewport={"width": 390, "height": 844},
        has_touch=True,
        is_mobile=True,
        device_scale_factor=1,
        reduced_motion="reduce",
    ) as context:
        page = context.new_page()
        page.goto(base + "?screen=progress", wait_until="domcontentloaded")
        active(page, "progress")
        page.wait_for_function("scrollY<=2")
        assert page.locator(".journey-number").inner_text() == "0 / 640"
        assert " ".join(page.locator(".journey-daily b").inner_text().split()) == "0 concluídos"
        page.screenshot(path=out / "progress-empty.png")
        print("PASS vazio", flush=True)


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("CHROME_BIN", "/tmp/chromium"),
            args=["--disable-dev-shm-usage", "--no-sandbox"],
        )
        run(browser, sys.argv[1], Path(sys.argv[2]))
        browser.close()
