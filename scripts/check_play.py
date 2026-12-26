"""ローカルの本編を使う任意のブラウザ検証。既存の保存データには触れない。"""
import shutil
from playwright.sync_api import expect, sync_playwright

URL = "http://127.0.0.1:3000/#classic"


def mobile(browser):
    context = browser.new_context(
        viewport={"width": 375, "height": 667}, is_mobile=True, has_touch=True
    )
    page = context.new_page()
    page.goto(URL)
    submit = page.locator("button[type=submit]")
    for week in range(7):
        page.locator("[name=hire]").tap()
        page.locator("[value=shop]").tap()
        submit.tap()
        answer = page.locator("[name=answer]").nth([1, 0, 0][week % 3])
        answer.tap()
        if week == 0:
            other = page.context.new_page()
            other.bring_to_front()
            page.bring_to_front()
            other.close()
            page.reload()
            expect(answer).to_be_checked()
        submit.tap()
        if week == 0:
            page.reload()
            expect(page.locator("section")).to_contain_text("280万円")
        if week < 6:
            submit.tap()
    expect(page.locator("h1")).to_have_text("倒産")
    page.reload()
    page.once("dialog", lambda dialog: dialog.accept())
    submit.tap()
    expect(page.locator("section")).to_contain_text("300万円")
    expect(page.locator("section")).to_contain_text("社員 0人")
    context.close()


def keyboard(browser):
    page = browser.new_page()
    page.goto(URL)
    expect(page.locator("h1")).to_be_focused()
    for key in ("Tab", "Space", "Tab", "Space", "Tab", "Enter",
                "Tab", "Space", "Tab", "Tab", "Enter"):
        page.keyboard.press(key)
    expect(page.locator("h1")).to_have_text("今週の決算")
    expect(page.locator("section")).to_contain_text("360万円")
    expect(page.locator("section")).to_contain_text("社員 1人")
    page.keyboard.press("Tab")
    page.keyboard.press("Enter")
    expect(page.locator("section")).to_contain_text("第2週")
    page.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
        print("Chromium", browser.version)
        mobile(browser)
        keyboard(browser)
        print("タッチ操作とキーボード操作の確認成功")
        browser.close()
