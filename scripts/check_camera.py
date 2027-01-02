"""縦画面でピンチ・ドラッグとタップを区別できるか確認する。"""
import shutil
from playwright.sync_api import sync_playwright, expect


def check(browser, w, h):
    page = browser.new_page(viewport={"width": w, "height": h},
                            has_touch=True, is_mobile=True)
    page.set_default_timeout(5000)
    page.clock.install()
    page.goto("http://127.0.0.1:3000/#studio")
    phone = page.locator("#telephone")
    actor = page.locator(".actor").first
    area = page.locator("#map")
    expect(phone).to_be_visible()
    client = page.context.new_cdp_session(page)

    def touch(event, *points):
        client.send("Input.dispatchTouchEvent", {
            "type": "touch" + event,
            "touchPoints": [{"x": x*w, "y": y*h, "id": i}
                            for i, (x, y) in enumerate(points)]})

    def gesture(start, end):
        touch("Start", *start)
        touch("Move", *end)
        touch("End")

    gesture([(.26, .67)], [(.3, .67)])
    expect(page.locator("#business form")).to_be_hidden()
    gesture([(.39, .42), (.61, .42)], [(.28, .42), (.72, .42)])
    expect(page.locator("#talk")).to_be_hidden()
    assert abs(area.bounding_box()["width"] - 2*w) < 3
    gesture([(.5, .55)], [(.95, .25)])
    assert area.bounding_box()["x"] > -w*.1
    phone.tap()
    page.select_option("select[name=project]", "shop")
    page.tap("#hangup")
    assert abs(area.bounding_box()["width"] - 2*w) < 3
    gesture([(.25, .28), (.75, .28)], [(.32, .28), (.68, .28)])
    assert w < area.bounding_box()["width"] < 1.6*w
    actor.tap()
    page.locator("#talk").get_by_text("閉じる").tap()
    page.get_by_role("button", name="全体表示に戻す").tap()
    assert area.bounding_box()["width"] == w
    phone.tap()
    expect(page.locator("select[name=project]")).to_have_value("shop")
    page.tap("#business form button")
    for _ in range(3):
        page.get_by_role("button", name="拡大").tap()
    gesture([(.85, .52)], [(.21, .21)])
    page.clock.fast_forward(10100)
    expect(actor).to_be_in_viewport(ratio=.99)
    actor.tap()
    expect(page.locator("#talk")).to_contain_text("案件の相談")
    print(w, h, "ピンチ・移動・電話・相談成功", flush=True)
    page.context.close()


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which("chromium"))
    for size in [(320, 568), (390, 844)]:
        check(browser, *size)
    browser.close()
