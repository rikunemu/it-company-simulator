"""社員の会話と本編の相談を独立したブラウザで確認する。"""
import shutil
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width": 375, "height": 667},
                            is_mobile=True, has_touch=True)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.set_default_timeout(8000)
    page.clock.install()
    page.goto("http://127.0.0.1:3000/#classic")
    actor = page.locator(".actor").first
    talk = page.locator("#talk")
    actor.press("Enter")
    talk.get_by_text("机を確認").tap()
    expect(page.locator("#buyPc")).to_be_visible()
    actor.tap()
    expect(talk).to_contain_text("創業者")
    expect(page.locator("#back")).to_have_count(0)
    talk.locator("button").first.tap()
    expect(talk).to_contain_text("正解です")
    talk.get_by_text("この社員に任せる").tap()
    expect(page.locator("#lead")).to_have_value("0")
    page.select_option("select[name=project]", "shop")
    page.tap("#business form button")
    page.clock.fast_forward(1000)
    rect = actor.bounding_box()
    page.touchscreen.tap(rect["x"]+rect["width"]/2,rect["y"]+rect["height"]/2)
    expect(talk).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.locator("#run")).to_have_text("作業を再開")
    page.tap("#run")
    page.clock.fast_forward(10000)
    actor.tap()
    expect(talk).to_contain_text("案件の相談")
    talk.locator("button").first.tap()
    expect(talk).to_be_hidden()
    expect(page.locator("#business")).to_contain_text("正解 ・ 手戻り 0万円")
    page.reload()
    page.tap("#run")
    page.clock.fast_forward(10100)
    expect(page.locator(".receipt")).to_contain_text("決算後の資金 360万円")
    assert not errors, errors
    print("社員イベント、担当指定、相談と復帰成功")
    browser.close()
