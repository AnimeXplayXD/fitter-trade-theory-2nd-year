"""Run against a local server with python tests/lesson_review.py [base-url]."""
import shutil
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8000").rstrip("/")
ROOT = Path(__file__).resolve().parents[1]
COUNTS = [6, 12, 11, 12, 11, 5]
STARTS = [1, 5, 13, 15, 24, 26]


def examples(page, phase):
    if phase == 1:
        expect(page.locator("#cl-out-min")).to_have_text("18.0 mm")
        expect(page.locator("#pc-out-ts")).to_have_text("500 N/mm²")
        expect(page.locator("#pc-out-ys")).to_have_text("400 N/mm²")
        page.locator('[data-idx="3"]').click()
        for point in page.locator("[data-pt]").all():
            point.click()
            expect(page.locator("#lineup-caption")).to_contain_text(point.get_attribute("data-pt") + " —")
    elif phase == 2:
        for example in ["a", "b"]:
            page.locator("#tq-ex-" + example).click()
            expect(page.locator("#tq-out-t")).to_have_text("20.0 N·m")
        expect(page.locator(".highlight-row").filter(has_text="M4")).to_contain_text("do not use")
    elif phase == 3:
        for i, button in enumerate(page.locator("#vib-tabs button").all()):
            button.click()
            page.locator("#vib-run-btn").click()
            expect(page.locator("#vib-banner")).not_to_contain_text("Press Start")
            if i == 4:
                expect(page.locator('[data-lid="castle"]')).to_have_attribute("aria-pressed", "true")
    elif phase == 4:
        keys = ["parallel", "gib", "woodruff", "flat", "round"]
        diameters = [40, 46, 30, 24, 30]
        for i, button in enumerate(page.locator("#calc-mode-tabs button").all()):
            button.click()
            expect(page.locator("#shaft-dia")).to_have_value(str(diameters[i]))
            expect(page.locator(f'[data-kid="{keys[i]}"]')).to_have_attribute("aria-pressed", "true")
            page.locator("#shaft-dia").press("ArrowRight")
            expect(page.locator("#prop-note")).to_contain_text("Practice diameter")
            expect(page.locator("#key-calc-wrap .calc-title")).to_contain_text(f"D = {diameters[i]+2} mm")
    elif phase == 5:
        tasks = page.locator("#match-tabs button")
        expect(tasks).to_have_count(11)
        figures = [2, 3, 5, 8, 10, 7, 1, 4, 6, 9, 11]
        for task, figure in zip(tasks.all(), figures):
            task.click()
            expect(page.locator("#m-desc")).to_contain_text(f"(Fig {figure})")
            expect(page.locator(".model-picker button").nth(figure-1)).to_have_attribute("aria-pressed", "true")



def review(browser, webgl):
    page = browser.new_page(viewport={"width": 1060 if webgl else 320, "height": 980},
                            reduced_motion="reduce")
    page.set_default_timeout(20000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    for index, count in enumerate(COUNTS):
        topic = next((ROOT / "chapters/01-assembly").glob(f"{index+1:02}-*.html"))
        page.goto(f"{BASE}/{topic.relative_to(ROOT).as_posix()}", wait_until="domcontentloaded")
        stage = page.locator(".lesson-hero .studio-stage")
        stage.scroll_into_view_if_needed()
        expect(stage).to_have_attribute("data-render-mode", "webgl" if webgl else "illustration",
                                        timeout=20000)
        buttons = page.locator(".lesson-hero .model-picker button")
        expect(buttons).to_have_count(count)
        if webgl:
            for button in buttons.all():
                button.click()
                expect(button).to_have_attribute("aria-pressed", "true")
                stage.scroll_into_view_if_needed()
                if index < 5:
                    demo = stage.locator(".studio-demo")
                    expect(demo).to_be_visible(timeout=12000)
                    demo.click()
                    expect(demo).to_have_text("Replay motion", timeout=12000)
                    slider = page.locator(".demo-seek input")
                    expect(slider).to_have_value("100")
                    slider.press("Home")
                    expect(slider).to_have_value("0")
        elif index < 5:
            page.locator(".compare").click()
            select = page.locator(".book-tools select")
            for n in range(STARTS[index], STARTS[index+1]):
                select.select_option(str(n))
                page.locator(".book-scan img").evaluate("e => e.decode()")
                assert page.locator(".book-tools a").get_attribute("href").endswith(f"#page={n+16}")
            page.locator(".enlarge").click()
            assert page.locator(".book-scan").evaluate("e => e.scrollWidth > e.clientWidth")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.locator(".compare").click()
        if index < 5:
            page.locator(".end-view").click()
            page.locator(".magnification input").press("End")
            expect(page.locator(".inspection output")).to_have_text("2×")
            page.locator("#view-reset, #fastener-reset").click()
            expect(page.locator(".inspection output")).to_have_text("1×")
        if not webgl:
            examples(page, index+1)
        assert not errors, errors
        print(topic.stem, "WebGL" if webgl else "mobile illustration", flush=True)
    page.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        for webgl in [True, False]:
            flags = (["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
                     if webgl else ["--disable-webgl"])
            browser = playwright.chromium.launch(executable_path=shutil.which("chromium"),
                                                 args=flags + ["--no-proxy-server"])
            review(browser, webgl)
            browser.close()
