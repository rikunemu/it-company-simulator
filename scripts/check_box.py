"""箱庭の連続プレイと中断復帰を独立したブラウザで確認する。"""
import shutil
from playwright.sync_api import expect, sync_playwright

URL = "http://127.0.0.1:3000/"


def check_map(page):
    for selector in ["#drawing canvas", "#people", "#businessSave"]:
        expect(page.locator(selector)).to_have_count(1)
    expect(page.locator("#map .desk")).to_have_count(4)
    assert page.evaluate("document.querySelector('dialog').scrollWidth <= innerWidth")


def ten_weeks(browser):
    page = browser.new_page(viewport={"width": 392, "height": 650},
                            is_mobile=True, has_touch=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto(URL)
    cash = 300
    for week in range(1, 11):
        expect(page.locator("#business")).to_contain_text(f"第{week}週")
        check_map(page)
        page.tap("#orders")
        page.select_option("#business select[name=project]", "shop")
        if week <= 4:
            page.tap("#business summary")
            page.select_option("#recruit", "運用")
        page.tap("#business form button")
        if week == 1:
            expect(page.locator("#status")).to_contain_text("出勤中")
            first = page.locator("#people").evaluate("canvas => canvas.toDataURL()")
            page.clock.fast_forward(4200)
            expect(page.locator("#status")).to_contain_text("作業中")
            assert first != page.locator("#people").evaluate("canvas => canvas.toDataURL()")
        page.tap("#rate")
        expect(page.locator("#rate")).to_have_text("2倍速")
        # ブラウザの時計だけ進め、ゲームの状態は画面操作で変更する。
        page.clock.fast_forward(5100)
        expect(page.locator("#business h2")).to_contain_text("50%")
        page.locator("#business button").nth([0, 1, 1][(week-1) % 3]).tap()
        expect(page.locator("#business")).to_contain_text("正解 ・ 手戻り 0万円")
        page.tap("#run")
        page.clock.fast_forward(5100)
        cash += 60 - min(week-1, 4) * 10
        receipt = page.locator("#business .receipt")
        expect(receipt).to_contain_text(f"決算後の資金 {cash}万円")
        expect(receipt).to_contain_text(f"年商 {week*120:,}万円")
        check_map(page)
        page.tap("#business button")
    expect(page.locator("#business")).to_contain_text("第11週")
    expect(page.locator("#floor")).to_have_value("2")
    page.reload()
    expect(page.locator("#business")).to_contain_text("第11週")
    expect(page.locator("#business")).to_contain_text("資金 600万円")
    check_map(page)
    assert not errors, errors
    page.close()


def keyboard(browser):
    page = browser.new_page(reduced_motion="reduce")
    page.goto(URL)
    page.locator("#orders").press("Enter")
    field = page.locator("#business select[name=project]")
    field.press("ArrowDown")
    expect(field).to_have_value("shop")
    for key in ["Tab", "Enter", "Tab", "Tab", "ArrowDown", "Tab", "Enter"]:
        page.keyboard.press(key)
    expect(page.locator("#status")).to_contain_text("出勤中")
    people = page.locator("#people")
    first = people.evaluate("canvas => canvas.toDataURL()")
    page.wait_for_function("document.querySelector('progress[aria-label=開発進捗]').value >= 600")
    assert first == people.evaluate("canvas => canvas.toDataURL()")
    page.locator("#run").press("Enter")
    progress = page.inner_text("#percent")
    page.reload()
    expect(page.locator("#run")).to_have_text("作業を再開")
    expect(page.locator("#percent")).to_have_text(progress)
    page.locator("#rate").press("Enter")
    page.locator("#run").press("Enter")
    expect(page.locator("#status")).to_contain_text("作業中")
    expect(page.locator("#business h2")).to_contain_text("50%", timeout=9000)
    page.locator("#business button").first.press("Enter")
    page.locator("#run").press("Enter")
    expect(page.locator(".receipt")).to_contain_text("社員 1人", timeout=9000)
    page.locator("#business button").press("Enter")
    expect(page.locator("#business")).to_contain_text("第2週")
    page.close()


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shutil.which("chromium"))
        print("Chromium", browser.version)
        ten_weeks(browser)
        print("10週の収支・描画・再開を確認")
        keyboard(browser)
        print("動作軽減とキー操作を確認")
        browser.close()
