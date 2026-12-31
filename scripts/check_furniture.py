"""独立したブラウザで箱庭の設備編集を検証する。"""
import shutil
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width": 375, "height": 667},
                            is_mobile=True, has_touch=True, reduced_motion="reduce")
    page.set_default_timeout(6000)
    page.clock.install()
    page.goto("http://127.0.0.1:3000/")
    info = page.locator("#seatInfo")
    seats = page.locator("#map > .desk")
    seats.nth(1).tap()
    expect(info).to_have_text("席2 ・ 空席")
    seats.first.tap(position={"x": 5, "y": 5})
    expect(info).to_contain_text("Lv.1　経験 0/6")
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
    first_floor = shelf.get_attribute("aria-label")

    def deliver(week, answer):
        hire = week <= 4
        page.select_option("#business select", "shop")
        page.tap("#business summary")
        if hire:
            page.select_option("#recruit", "Web" if week == 4 else "運用")
        else:
            page.select_option("#lead", "4")
            expect(page.locator("#training")).to_contain_text("実践・納品で経験 +2")
            page.select_option("#training", "実践")
        # 1階の書棚で3万円、5週目からは2階分と合わせて6万円削減。
        profit = 63 - (week - 1) * 10 if hire else 26
        if week == 6:
            profit -= 70  # Web担当Lv.1で誤答
        result = "誤答" if week == 6 else "正答"
        expect(page.locator("#quote")).to_contain_text(f"{result} {profit:+}万円")
        page.tap("#business form button")
        if week == 5:
            page.reload()
            expect(page.locator("#run")).to_have_text("作業を再開")
            page.select_option("#floor", "1")
            expect(page.locator("#findLead")).to_have_text("担当：2階へ")
            page.locator("#findLead").press("Enter")
            expect(page.locator(".assigned .deskFlag")).to_have_text("担当")
            page.tap("#run")
        page.clock.fast_forward(10100)
        if week == 5:
            page.select_option("#floor", "1")
            expect(page.locator("#findLead")).to_have_text("相談：2階へ")
            page.tap("#findLead")
            page.reload()
        flag = page.locator(".deskFlag:visible")
        expect(flag).to_have_count(1)
        expect(flag).to_have_text("相談！")
        assert flag.evaluate("e => getComputedStyle(e).pointerEvents === 'none'")
        if week == 5:
            expect(page.locator("#business h2")).to_contain_text("社員4からの相談")
            seats.first.tap(position={"x": 5, "y": 5})
            expect(info).to_contain_text("相談中")
        page.locator("#business button").nth(answer).tap()
        expect(page.locator('[data-kind="ask"]')).to_have_count(0)
        page.tap("#run")
        page.clock.fast_forward(10100)
        expect(page.locator(".receipt")).to_contain_text(
            f"{result}・実収支 {profit:+}万円（予想差 0万円）"
        )

    for week, choice in enumerate([0, 1, 1, 0], 1):
        deliver(week, choice)
        if week == 3:
            up = page.locator('[data-kind="up"]')
            expect(up).to_have_text("↑Lv.2")
            expect(page.locator(".promotions")).to_contain_text("創業者 Lv.2")
            assert up.evaluate("e => getComputedStyle(e).animationName === 'none'")
            page.reload()
            expect(page.locator(".promotions")).to_have_count(1)
            expect(page.locator(".pop")).to_have_count(0)
        page.tap("#business button")
    expect(page.locator("#floor")).to_have_value("2")
    page.tap("#editFloor")
    expect(shelf).to_have_count(0)
    page.once("dialog", lambda d: d.dismiss())
    free.first.tap()
    expect(shelf).to_have_count(0)
    page.once("dialog", lambda d: d.accept())
    free.first.tap()
    page.tap("#editFloor")
    shelf.tap()
    shelf.tap()
    expect(page.locator("#editor")).to_contain_text("移動を取り消しました")
    shelf.tap()
    page.once("dialog", lambda d: d.accept())
    free.first.tap()
    second_floor = shelf.get_attribute("aria-label")
    assert first_floor != second_floor
    page.select_option("#business select", "shop")
    expect(page.locator("#quote")).to_contain_text("案件費 24万円")
    deliver(5, 1)
    expect(page.locator(".receipt")).to_contain_text("参加者全員に経験 +2")
    expect(page.locator(".receipt")).to_contain_text("社員4の実践追加経験 +2")
    receipt = page.locator(".receipt").inner_text()
    assert "決算後の資金 438万円" in receipt
    page.reload()
    expect(page.locator(".receipt")).to_have_text(receipt, use_inner_text=True)
    expect(page.locator(".deskFlag:visible")).to_have_text("経験+4")
    seats.first.tap(position={"x": 5, "y": 5})
    expect(info).to_contain_text("Lv.1　経験 4/6")
    page.tap("#business button")
    page.reload()
    for floor, label in [("1", first_floor), ("2", second_floor)]:
        page.select_option("#floor", floor)
        expect(shelf).to_have_count(1)
        expect(shelf).to_have_attribute("aria-label", label)
        seats.first.tap(position={"x": 5, "y": 5})
        expected = "Lv.2　経験 4/6" if floor == "1" else "Lv.1　経験 4/6"
        expect(info).to_contain_text(expected)
    for week, choice in enumerate([0, 0, 1, 1, 0], 6):
        deliver(week, choice)
        page.tap("#business button")
    page.reload()
    expect(page.locator("#business")).to_contain_text("第11週")
    expect(page.locator("#business")).to_contain_text("資金 498万円")
    seats.first.tap(position={"x": 5, "y": 5})
    expect(info).to_contain_text("Lv.4　経験 5/6")
    print("10週の予想と決算、複数階の設備・育成・復帰を確認")
    browser.close()
