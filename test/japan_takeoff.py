"""Optional browser regression: python test/japan_takeoff.py [URL] [--cpu]
Requires Python Playwright and Chrome. Defaults to the local standalone build.
"""
from argparse import ArgumentParser
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = ArgumentParser()
offline = Path(__file__).resolve().parents[2] / "MIAOWL_CHAOS_v3.1.html"
parser.add_argument("url", nargs="?", default=offline.as_uri())
parser.add_argument("--cpu", action="store_true")
parser.add_argument("--tablet", action="store_true")
parser.add_argument("--desktop", action="store_true")
args = parser.parse_args()
touch = not args.desktop
width, height = (1280, 800) if args.desktop else (1024, 768) if args.tablet else (390, 844)

with sync_playwright() as pw:
    flags = ["--disable-webgl"] if args.cpu else ["--enable-unsafe-swiftshader"]
    browser = pw.chromium.launch(channel="chrome", args=flags)
    page = browser.new_page(viewport={"width": width, "height": height},
                            has_touch=touch, is_mobile=touch, device_scale_factor=2 if touch else 1)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)) if not errors else None)
    # No live map data or user save is needed to leave the deck.
    page.route("https://cyberjapandata.gsi.go.jp/**", lambda r: r.fulfill(status=404))
    page.goto(args.url, wait_until="domcontentloaded", timeout=90000)
    page.locator("#japan:enabled").wait_for(timeout=90000)
    mode = page.locator("#renderMode").text_content()
    print(page.title(), mode, width, height, flush=True)
    assert mode == ("軽量3D" if args.cpu else "高画質3D")

    def press(selector):
        button = page.locator(selector)
        button.tap() if touch else button.click()

    press("#japan")
    if touch:
        press("#shipRoom")
        press("#toHome")
    else:
        # The desktop game captures the pointer at the helm.
        page.locator("#shipRoom").wait_for()
        page.keyboard.press("z")
        page.locator("#toHome").wait_for()
        page.keyboard.press("h")
    action = page.locator("[data-act=jump]")
    page.wait_for_function("""() => !document.body.matches('.indoors,.piloting')
        && document.querySelector('[data-act=jump] small').textContent === 'ジャンプ'""")
    if touch:
        action.wait_for()
        rect = action.bounding_box()
        session = page.context.new_cdp_session(page)
        session.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [
            {"x": rect["x"] + rect["width"]/2, "y": rect["y"] + rect["height"]/2}]})
    else:
        page.keyboard.down("Space")
    try:
        # The simulation and sounds can continue even if update throws before
        # drawing. Check the rendered HUD transition and the actual canvas.
        page.wait_for_function("""() => document.querySelector('[data-act=jump] small').textContent === '上昇'
            && Number(document.getElementById('skySpeed').textContent) > 0""", timeout=20000)
        canvas = page.locator("#scene canvas").first
        first = canvas.screenshot()
        page.wait_for_timeout(600)
        assert first != canvas.screenshot(), "Frozen canvas after takeoff"
    finally:
        if touch:
            session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        else:
            page.keyboard.up("Space")
        if errors:
            raise AssertionError(errors[0])
    page.wait_for_timeout(500)
    assert not errors, errors
    print("PASS: cockpit -> cabin -> deck -> flight, canvas still updating")
    browser.close()
