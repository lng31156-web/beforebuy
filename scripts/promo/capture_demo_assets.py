import os
import time
from playwright.sync_api import sync_playwright

URL = os.environ.get("CAPTURE_URL", "https://geo-ad-planner-ebhfprakvq-el.a.run.app")
OUT = "/home/antigravity/deliverables/assets"
os.makedirs(OUT, exist_ok=True)


def wait_for_images(page):
    page.wait_for_timeout(700)
    page.evaluate(
        """() => Promise.all(Array.from(document.querySelectorAll('img')).map(img =>
            img.complete ? Promise.resolve() : new Promise(r => {
                img.addEventListener('load', r, { once: true });
                img.addEventListener('error', r, { once: true });
                setTimeout(r, 2500);
            })
        ))"""
    )
    page.wait_for_timeout(400)


def save_card_preview(page, filename):
    # Capture only the crisp 460x460 (x2 DPR = 920x920) card preview inside #cardnews-modal
    wait_for_images(page)
    loc = page.locator("#cardnews-modal .sm\\:h-\\[460px\\]").first
    loc.wait_for(state="visible", timeout=10000)
    loc.screenshot(path=os.path.join(OUT, filename))
    print(f"Saved {filename}")


def click_preset(page, keyword):
    for attempt in range(2):
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(250)
        btn = page.locator("button", has_text=keyword).first
        btn.wait_for(state="visible", timeout=10000)
        btn.click()
        try:
            page.wait_for_selector("#asset-studio-bar", timeout=35000)
            wait_for_images(page)
            page.wait_for_timeout(600)
            return
        except Exception:
            if attempt == 1:
                raise
            print(f"Retrying preset '{keyword}' after transient wait...")
            page.wait_for_timeout(2000)


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=["--disable-dev-shm-usage", "--no-sandbox"],
        )
        context = browser.new_context(
            viewport={"width": 1440, "height": 900},
            device_scale_factor=2,
            locale="ko-KR",
        )
        page = context.new_page()
        print(f"Loading {URL} ...")
        page.goto(URL, wait_until="networkidle", timeout=45000)
        wait_for_images(page)
        page.wait_for_timeout(800)

        # 01: Landing
        page.screenshot(path=os.path.join(OUT, "01_landing.png"))
        print("Saved 01_landing.png")

        # Run Preset 1: 탈모 샴푸 (Ad Mode)
        click_preset(page, "탈모 샴푸: 1위 브랜드 인용 출처 역추적")
        page.locator("#asset-studio-bar").scroll_into_view_if_needed()
        page.evaluate("window.scrollBy(0, -18)")
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(OUT, "02_summary_proof.png"))
        print("Saved 02_summary_proof.png")

        # 03: Ranking + Copy comparison
        page.locator("#ranking-comparison").scroll_into_view_if_needed()
        page.evaluate("window.scrollBy(0, -24)")
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(OUT, "03_models_copy.png"))
        print("Saved 03_models_copy.png")

        # 04: Run A/B blind test (live Gemini 3.5 Flash-Lite)
        ab_btn = page.locator("#btn-run-ab-test")
        ab_btn.scroll_into_view_if_needed()
        page.wait_for_timeout(300)
        for attempt in range(2):
            ab_btn.click()
            try:
                page.wait_for_function(
                    """() => {
                        const el = document.querySelector('#ab-blind-test');
                        return el && el.innerText.includes('%') && el.innerText.includes('페르소나');
                    }""",
                    timeout=18000,
                )
                break
            except Exception:
                if attempt == 1:
                    raise
                print("Retrying A/B blind test click after transient wait...")
                page.wait_for_timeout(2000)
        page.locator("#ab-blind-test").scroll_into_view_if_needed()
        page.evaluate("window.scrollBy(0, -24)")
        page.wait_for_timeout(500)
        page.screenshot(path=os.path.join(OUT, "04_ab_test.png"))
        print("Saved 04_ab_test.png")

        # 05: Content briefs + KPI
        page.locator("#content-briefs").scroll_into_view_if_needed()
        page.evaluate("window.scrollBy(0, -20)")
        wait_for_images(page)
        page.screenshot(path=os.path.join(OUT, "05_briefs_kpi.png"))
        print("Saved 05_briefs_kpi.png")

        # 06: Beauty CardNews Slide 1
        page.locator("#btn-open-cardnews").click()
        page.wait_for_selector("#cardnews-modal", timeout=10000)
        save_card_preview(page, "06_card_beauty.png")
        page.locator("#btn-close-cardnews").click()
        page.wait_for_timeout(250)

        # 07: Tech CardNews Slide 1 (로봇청소기)
        click_preset(page, "로봇청소기: ChatGPT 사각지대")
        page.locator("#btn-open-cardnews").click()
        page.wait_for_selector("#cardnews-modal", timeout=10000)
        save_card_preview(page, "07_card_tech.png")
        page.locator("#btn-close-cardnews").click()
        page.wait_for_timeout(250)

        # 08 & 09: F&B CardNews Slide 1 & Slide 2 (국산 맥주)
        click_preset(page, "국산 맥주: 네이버 vs ChatGPT")
        page.locator("#btn-open-cardnews").click()
        page.wait_for_selector("#cardnews-modal", timeout=10000)
        save_card_preview(page, "08_card_fnb_poster.png")
        page.locator("#cardnews-modal button", has_text="02.").first.click()
        page.wait_for_timeout(350)
        save_card_preview(page, "09_card_fnb_coaster.png")
        page.locator("#btn-close-cardnews").click()
        page.wait_for_timeout(250)

        # 10: Product Mode (신제품 스펙 기획 모드)
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(250)
        page.locator("#tab-mode-product").click()
        page.wait_for_timeout(300)
        click_preset(page, "탈모 샴푸: 2030 저자극")
        page.locator("#product-plan-view").scroll_into_view_if_needed()
        page.evaluate("window.scrollBy(0, -24)")
        wait_for_images(page)
        page.screenshot(path=os.path.join(OUT, "10_product_mode.png"))
        print("Saved 10_product_mode.png")

        browser.close()
        print("All 10 live screenshots captured successfully!")


if __name__ == "__main__":
    main()
