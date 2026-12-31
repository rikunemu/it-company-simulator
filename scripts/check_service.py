"""自社サービスの公開・受託・改良をスマホ相当の独立ブラウザで確認。"""
import shutil
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width": 320, "height": 568},
                            is_mobile=True, has_touch=True)
    page.clock.install()
    page.goto("http://127.0.0.1:3000/")
    for week, (profit, answer, cash) in enumerate(
            [(-90, 0, 210), (82, 0, 292), (-69, 1, 223)], 1):
        if week == 2:
            page.tap("#orders")
            page.select_option("select[name=project]", "shop")
            expect(page.locator("#quote")).to_contain_text("利用料 +30万円")
        else:
            page.tap("#product")
        expect(page.locator("#quote")).to_contain_text(f"正答 {profit:+}万円")
        start = page.locator("#business form button")
        expect(start).to_be_in_viewport(ratio=0.99)
        start.tap()
        page.clock.fast_forward(10100)
        if week == 3:
            page.reload()
        page.locator("#business button").nth(answer).tap()
        page.tap("#run")
        page.clock.fast_forward(10100)
        page.reload()
        receipt = page.locator(".receipt")
        expect(receipt).to_contain_text(f"決算後の資金 {cash}万円")
        expect(receipt).to_contain_text("予想差 0万円")
        page.tap("#business button")
    page.reload()
    expect(page.locator("#companySummary")).to_contain_text("540人・人気 54/100")
    expect(page.locator("#companySummary")).to_contain_text("年商179万円")
    browser.close()
    print("公開・受託・改良・復元成功")
