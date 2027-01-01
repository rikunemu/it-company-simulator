"""新旧画面を別の保存領域で遊び、同じ判断で決算を比較する。"""
import shutil
from playwright.sync_api import expect, sync_playwright


def play(browser, width, height, studio):
    page = browser.new_page(viewport={"width": width, "height": height},
                            is_mobile=True, has_touch=True)
    page.set_default_timeout(5500)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.clock.install()
    page.goto("http://127.0.0.1:3000/" + ("#studio" if studio else "#office"))
    trigger = "#telephone" if studio else "#orders"
    expect(page.locator(trigger)).to_be_visible()
    page.tap(trigger)
    project = page.locator("select[name=project]")
    project.select_option("shop")
    page.tap("#hangup" if studio else "#orders")
    page.tap(trigger)
    expect(project).to_have_value("shop")
    page.tap("#business form button")
    page.clock.fast_forward(10100)
    actor = page.locator(".actor").first
    expect(page.locator('[data-kind="ask"]')).to_be_visible()
    actor.tap()
    page.locator("#talk button").first.tap()
    page.reload()
    page.tap("#run")
    page.clock.fast_forward(10100)
    receipt = page.locator(".receipt")
    expect(receipt).to_contain_text("決算後の資金 360万円")
    result = receipt.inner_text()
    page.tap("#business button")
    expect(page.locator(trigger)).to_be_visible()
    if studio:
        expect(page.locator("#office-title")).to_contain_text("第2週")
        page.tap("#switchOffice")
        expect(page.locator("#business")).to_contain_text("資金 360万円")
        page.tap("#switchOffice")
        expect(page.locator("#funds")).to_have_text("資金 360万円")
    assert not errors, errors
    page.context.close()
    return result


def check_consultation_floor(browser):
    page = browser.new_page(viewport={"width":320, "height":568},
                            is_mobile=True, has_touch=True)
    page.set_default_timeout(6000)
    page.clock.install()
    page.goto("http://127.0.0.1:3000/#studio")
    for week, answer in enumerate([0,1,1,0,1]):
        page.tap("#telephone")
        page.select_option("select[name=project]", "shop")
        if week < 4:
            page.tap("#business summary")
            page.select_option("#recruit","運用")
        else:
            expect(page.locator("#floor")).to_have_value("2")
        page.tap("#business form button")
        page.clock.fast_forward(10100)
        expect(page.locator("#floor")).to_have_value("1")
        page.locator(".actor").first.tap()
        page.locator("#talk button").nth(answer).tap()
        page.tap("#run")
        page.clock.fast_forward(10100)
        page.tap("#business button")
    print("2階から1階への相談切替成功")
    page.context.close()


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which("chromium"))
    baseline = play(browser, 375, 667, False)
    for size in [(375, 667), (320, 568), (390, 844)]:
        assert play(browser, *size, True) == baseline
        print(size, "受注・相談・再開・決算・画面切替成功", flush=True)
    check_consultation_floor(browser)
    browser.close()
