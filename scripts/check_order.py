"""箱庭の案件選択直後にスクロールなしで受注できることを確認する。"""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which("chromium"))
    for width, height in [(392, 650), (320, 568), (375, 667), (430, 800)]:
        page = browser.new_page(viewport={"width": width, "height": height},
                                is_mobile=True, has_touch=True)
        page.goto("http://127.0.0.1:3000/")
        page.wait_for_selector("#business select")
        assert page.locator("#tour").count() == 0
        page.locator("#map button").first.tap()
        assert "創業者" in page.inner_text("#seatInfo")
        page.locator("#map button").nth(1).press("Enter")
        assert "空席" in page.inner_text("#seatInfo")
        page.evaluate("document.querySelector('dialog').scrollTop = 0")
        page.select_option("#business select", "files")
        button = page.locator("#business form button")
        assert button.is_enabled()
        assert button.evaluate("""b => {
          const rect=b.getBoundingClientRect()
          const dialog=b.closest('dialog')
          return dialog.scrollTop===0 && rect.bottom<=dialog.getBoundingClientRect().bottom
            && rect.bottom<=innerHeight && rect.top>=0
            && document.elementFromPoint(rect.x+rect.width/2,rect.y+20)===b
        }"""), (width,height,button.bounding_box())
        button.tap()
        page.wait_for_selector("#run")
        page.close()
        print(width, height, "OK")
    browser.close()
