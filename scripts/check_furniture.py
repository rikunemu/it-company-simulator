"""独立したブラウザで箱庭の設備編集を検証する。"""
import shutil
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width": 375, "height": 667},
                            is_mobile=True, has_touch=True)
    page.set_default_timeout(6000)
    page.goto("http://127.0.0.1:3000/")
    page.select_option("#business select", "shop")
    page.tap("#editFloor")
    free = page.locator("#fixtures .free")
    shelf = page.locator("#fixtures .shelf")
    page.once("dialog", lambda d: d.dismiss())
    free.first.tap()
    expect(shelf).to_have_count(0)
    page.once("dialog", lambda d: d.accept())
    free.first.tap()
    expect(page.locator("#quote")).to_contain_text("案件費 27万円")
    expect(page.locator("#business")).to_contain_text("資金 260万円")
    page.locator("#editFloor").press("Enter")
    initial = shelf.get_attribute("aria-label")
    shelf.press("Enter")
    page.once("dialog", lambda d: d.accept())
    free.last.press("Enter")
    page.reload()
    expect(shelf).to_have_count(1)
    assert shelf.get_attribute("aria-label") != initial
    expect(page.locator("#business")).to_contain_text("資金 260万円")
    page.tap("#editFloor")
    shelf.tap()
    page.tap("#editor button")
    expect(page.locator("#business")).to_be_visible()
    print("設備の取消・購入・移動・復元に成功")
    browser.close()
