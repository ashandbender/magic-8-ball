import os
from playwright.sync_api import sync_playwright

OUT = "/home/hatch/workspace/magic-8-ball/screenshots"
os.makedirs(OUT, exist_ok=True)

with sync_playwright() as p:
    b = p.chromium.launch()
    # Desktop
    pg = b.new_page(viewport={"width": 1280, "height": 800})
    pg.goto("http://localhost:3000/", wait_until="networkidle")
    pg.wait_for_timeout(2000)
    pg.screenshot(path=f"{OUT}/ball-desktop.png")
    pg.close()
    # Charm 480x480, plain
    pg = b.new_page(viewport={"width": 480, "height": 480})
    pg.goto("http://localhost:3000/", wait_until="networkidle")
    pg.wait_for_timeout(2000)
    pg.screenshot(path=f"{OUT}/ball-charm.png")
    # Charm with the ball tapped, to show an answer
    try:
        pg.click("#ball", timeout=5000)
        pg.wait_for_timeout(1200)
        pg.screenshot(path=f"{OUT}/ball-charm-answered.png")
    except Exception as e:
        print("tapped shot skipped:", e)
    pg.close()
    b.close()
print("done:", sorted(os.listdir(OUT)))
