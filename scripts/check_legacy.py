"""隔離したブラウザで旧箱庭保存とクラシックの独立性を確認する。"""
import shutil
from playwright.sync_api import expect, sync_playwright

URL = "http://127.0.0.1:3000/"
BOX = "it-company-simulator:v2"
CLASSIC = "it-company-simulator:v1"

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width": 375, "height": 667},
                            is_mobile=True, has_touch=True)
    page.goto(URL + "#classic")
    page.locator("[value=shop]").tap()
    page.tap("button[type=submit]")
    page.locator("[name=answer]").first.tap()

    def saved(key):
        return page.evaluate("key => localStorage.getItem(key)", key)

    classic = saved(CLASSIC)
    assert classic
    # 設備・担当・採用分野・育成方針がない時期の1週分。
    old = {"version": 2, "pending": None, "history": [
        {"id": "shop", "hire": True, "answer": 0, "question": "resize"}
    ]}
    page.evaluate("([key,data]) => localStorage.setItem(key,JSON.stringify(data))",
                  [BOX, old])
    page.reload()
    page.tap("#play")
    expect(page.locator("#business")).to_contain_text("資金 360万円")
    page.locator("#map > button").nth(1).tap()
    expect(page.locator("#seatInfo")).to_contain_text("データベース")
    page.select_option("select[name=project]", "shop")
    expect(page.locator("#quote")).to_contain_text("正答 +50万円")
    page.tap("#business form button")
    page.wait_for_selector("#run")
    page.tap("#back")
    expect(page.locator("[name=answer]").first).to_be_checked()
    assert saved(CLASSIC) == classic
    box = saved(BOX)
    assert box
    page.tap("button[type=submit]")
    expect(page.locator("section")).to_contain_text("360万円")
    assert saved(CLASSIC) != classic and saved(BOX) == box
    page.reload()
    page.tap("#play")
    expect(page.locator("#run")).to_have_text("作業を再開")
    expect(page.locator("#business")).to_contain_text("第2週")
    browser.close()
    print("旧保存の復元、クラシックとの独立性、離脱復帰を確認")
