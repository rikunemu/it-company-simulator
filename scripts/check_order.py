"""箱庭の案件選択直後にスクロールなしで受注できることを確認する。"""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which("chromium"))
    for width, height in [(392, 650), (320, 568), (375, 667), (430, 800)]:
        page = browser.new_page(viewport={"width": width, "height": height},
                                is_mobile=True, has_touch=True)
        page.goto("http://127.0.0.1:3000/")
        page.wait_for_selector("#orders")
        assert not page.locator("#business form").is_visible()
        assert page.locator("#map").bounding_box()["width"] >= width*0.9
        page.tap("#orders")
        assert page.locator("#tour").count() == 0
        page.locator("#map .desk").first.tap(position={"x": 5, "y": 5})
        assert "創業者" in page.inner_text("#seatInfo")
        page.locator("#map .desk").nth(1).press("Enter")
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
        summary = page.locator("#business summary")
        summary.tap()
        page.select_option("#lead", "0")
        page.select_option("#training", "研究")
        page.select_option("#recruit", "ネットワーク")
        assert "創業者・研究" in summary.inner_text()
        assert "ネットワーク" in summary.inner_text()
        assert "翌週から週給10万円" in page.inner_text("#salary")
        assert button.evaluate("""b => {
          const r=b.getBoundingClientRect()
          return r.bottom <= innerHeight &&
            document.elementFromPoint(r.x+r.width/2,r.y+20)===b
        }"""), (width, height, button.bounding_box())
        summary.press("Enter")
        page.wait_for_selector("details:not([open])")
        assert page.input_value("#training") == "研究"
        assert page.input_value("#recruit") == "ネットワーク"
        assert button.bounding_box()["y"] + button.bounding_box()["height"] <= height
        page.tap("#orders")
        assert not page.locator("#business form").is_visible()
        stats = page.locator("#business > p")
        assert stats.is_visible(), "案件を閉じた後に経営状況が表示されない"
        for label in ("社員0人", "開発力1", "年商0万円", "目標"):
            assert label in stats.inner_text()
        page.locator("#orders").press("Enter")
        assert not stats.is_visible()
        assert page.input_value("select[name=project]") == "files"
        assert page.input_value("#lead") == "0"
        assert page.input_value("#training") == "研究"
        assert page.input_value("#recruit") == "ネットワーク"
        button.tap()
        page.wait_for_selector("#run")
        page.close()
        print(width, height, "OK")
    browser.close()
