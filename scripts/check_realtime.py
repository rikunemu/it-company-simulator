"""Ver.3.0 統合検証。起動中のローカル版を新規ブラウザで3週遊ぶ。"""
import shutil
from playwright.sync_api import expect, sync_playwright


def play(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height},
                            is_mobile=True, has_touch=True)
    page.set_default_timeout(7000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.clock.install()
    page.goto("http://127.0.0.1:3000/")
    page.tap("#editFloor")
    page.tap("#editor input[value=server]")
    page.once("dialog", lambda dialog: dialog.accept())
    page.locator("#fixtures .free").last.tap()
    actor = page.locator(".actor")
    talk = page.locator("#talk")
    flag = page.locator('[data-kind="idea"]')
    run = page.locator("#run")
    rate = page.locator("#rate")
    percent = page.locator("#percent")
    receipt = page.locator(".receipt")

    # 初期資金300からラック100を支払い、翌週から給与10と利用料を計上。
    for week, (profit, cash, answer) in enumerate(
            [(-81, 119, 0), (81, 200, 0), (-70, 130, 1)], 1):
        if week == 2:
            expect(flag).to_have_count(1)
            actor.nth(1).tap()
            talk.get_by_text("勉強会", exact=False).tap()
            expect(talk).to_contain_text("経験 1/6")
            talk.get_by_text("閉じる").tap()
            page.reload()
            expect(flag).to_have_count(0)
            for seat, xp in enumerate([3, 1]):
                actor.nth(seat).tap()
                expect(talk).to_contain_text(f"経験 {xp}/6")
                talk.get_by_text("閉じる").tap()
            page.tap("#orders")
            page.select_option("select[name=project]", "shop")
        else:
            page.tap("#product")
        if week == 1:
            page.tap("#business summary")
            page.select_option("#recruit", "運用")
        expect(page.locator("#quote")).to_contain_text(f"正答 {profit:+}万円")
        page.tap("#business form button")
        rate.tap()
        expect(rate).to_have_text("2倍速")
        if week == 2:
            page.clock.fast_forward(1500)
            run.tap()
            stopped = percent.inner_text()
            assert 15 <= int(stopped.rstrip("%")) < 50, stopped
            page.clock.fast_forward(30000)
            expect(percent).to_have_text(stopped)
            page.goto("about:blank")
            page.go_back()
            expect(run).to_have_text("作業を再開")
            expect(rate).to_have_text("2倍速")
            expect(percent).to_have_text(stopped)
            run.tap()
        if week == 3:
            # 作業中に離脱。画面外での経過時間は加算されない。
            page.clock.fast_forward(1200)
            page.goto("about:blank")
            page.clock.fast_forward(30000)
            page.go_back()
            expect(run).to_have_text("作業を再開")
            expect(rate).to_have_text("2倍速")
            restored = int(percent.inner_text().rstrip("%"))
            assert 12 <= restored < 50, restored
            run.tap()
        page.clock.fast_forward(5100)
        page.reload()
        actor.first.tap()
        expect(talk).to_contain_text("案件の相談")
        talk.locator("button").nth(answer).tap()
        expect(percent).to_have_text("50%")
        expect(run).to_have_text("作業を再開")
        run.tap()
        page.clock.fast_forward(5100)
        for _ in range(2):
            expect(receipt).to_contain_text(f"決算後の資金 {cash}万円")
            expect(receipt).to_contain_text("予想差 0万円")
            expect(receipt).to_contain_text("設備 9万円")
            page.reload()
        page.tap("#business button")
        print(width, week, cash, flush=True)

    page.reload()
    summary = page.locator("#companySummary")
    for text in ["540人・人気 54/100", "年商179万円"]:
        expect(summary).to_contain_text(text)
    expect(page.locator("#business")).to_contain_text("資金 130万円")
    expect(page.locator("#fixtures .server")).to_have_count(1)
    assert not errors, errors
    page.context.close()


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which("chromium"))
    for size in [(375, 667), (320, 568)]:
        play(browser, *size)
    browser.close()
