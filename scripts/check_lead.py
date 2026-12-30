"""担当者の見積・中断・決算を独立したブラウザで確認する。"""
import shutil
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width": 375, "height": 667},
                            is_mobile=True, has_touch=True)
    page.clock.install()
    page.goto("http://127.0.0.1:3000/")
    project = page.locator("select[name=project]")
    quote = page.locator("#quote")
    project.select_option("shop")
    expect(quote).to_contain_text("誤答時 80万円")
    page.tap("#business summary")
    page.select_option("#lead", "0")
    expect(quote).to_contain_text("誤答時 70万円")
    project.select_option("booking")
    expect(quote).to_contain_text("誤答時 80万円")
    project.select_option("shop")
    page.tap("#business form button")
    page.clock.fast_forward(10100)
    page.locator("#business button").nth(1).tap()
    page.reload()
    expect(page.locator("#business")).to_contain_text("手戻り 70万円")
    page.tap("#run")
    page.clock.fast_forward(10100)
    expect(page.locator(".receipt")).to_contain_text("手戻り 70万円（担当：創業者）")
    page.reload()
    expect(page.locator(".receipt")).to_contain_text("決算後の資金 290万円")
    browser.close()
    print("担当者の見積・中断・決算成功")
