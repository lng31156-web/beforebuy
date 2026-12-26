import json
import os
import time
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

APP_URL = os.environ.get("DEMO_URL", "https://geo-ad-planner-ebhfprakvq-el.a.run.app")
AUDIO_DIR = Path("/home/antigravity/deliverables/demo_audio")
RAW_DIR = Path("/home/antigravity/deliverables/demo_video_raw")
RAW_DIR.mkdir(parents=True, exist_ok=True)
DL_DIR = RAW_DIR / "downloads"
DL_DIR.mkdir(parents=True, exist_ok=True)

OVERLAY_INIT_JS = r"""
(() => {
  function ensureOverlay() {
    if (document.getElementById('__demo_overlay_root')) return;
    const style = document.createElement('style');
    style.textContent = `
      #__demo_overlay_root {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 2147483647;
        font-family: "Pretendard", "Noto Sans KR", -apple-system, BlinkMacSystemFont, sans-serif;
      }
      #demo-cursor {
        position: fixed;
        left: 960px;
        top: 540px;
        width: 30px;
        height: 30px;
        transform: translate(-3px, -2px);
        transition: left 0.48s cubic-bezier(0.22, 1, 0.36, 1), top 0.48s cubic-bezier(0.22, 1, 0.36, 1);
        filter: drop-shadow(0 4px 10px rgba(0,0,0,0.45));
      }
      #demo-ripple {
        position: fixed;
        left: 960px;
        top: 540px;
        width: 24px;
        height: 24px;
        margin-left: -12px;
        margin-top: -12px;
        border-radius: 999px;
        border: 3px solid #2563EB;
        background: rgba(37, 99, 235, 0.22);
        opacity: 0;
        transform: scale(0.4);
      }
      #demo-ripple.active {
        animation: demoRippleAnim 0.65s ease-out forwards;
      }
      @keyframes demoRippleAnim {
        0% { opacity: 0.95; transform: scale(0.45); }
        100% { opacity: 0; transform: scale(3.2); }
      }
      #demo-caption {
        position: fixed;
        left: 50%;
        bottom: 24px;
        transform: translateX(-50%);
        display: flex;
        align-items: center;
        gap: 14px;
        max-width: 1620px;
        padding: 13px 24px;
        border-radius: 999px;
        background: rgba(11, 15, 25, 0.90);
        backdrop-filter: blur(12px);
        border: 1.5px solid rgba(255, 255, 255, 0.18);
        box-shadow: 0 18px 46px rgba(0, 0, 0, 0.42);
        color: #FFFFFF;
        font-size: 20px;
        font-weight: 700;
        letter-spacing: -0.01em;
        white-space: nowrap;
      }
      #demo-caption-badge {
        padding: 5px 12px;
        border-radius: 999px;
        background: #2563EB;
        color: #FFFFFF;
        font-size: 13px;
        font-weight: 900;
        letter-spacing: 0.04em;
      }
      #demo-caption-source {
        padding-left: 14px;
        border-left: 1px solid rgba(255,255,255,0.22);
        color: #6EE7B7;
        font-size: 13px;
        font-weight: 800;
      }
    `;
    document.head.appendChild(style);

    const root = document.createElement('div');
    root.id = '__demo_overlay_root';
    root.innerHTML = `
      <div id="demo-ripple"></div>
      <svg id="demo-cursor" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M5 3L22 14L13.5 16L10 24L5 3Z" fill="#0B0F19" stroke="#FFFFFF" stroke-width="2.2" stroke-linejoin="round"/>
      </svg>
      <div id="demo-caption">
        <span id="demo-caption-badge">LIVE DEMO</span>
        <span id="demo-caption-text">GEO-Ad Planner v2 실제 사용 시연</span>
        <span id="demo-caption-source">출처: GenRank.com</span>
      </div>
    `;
    document.body.appendChild(root);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureOverlay);
  } else {
    ensureOverlay();
  }
  window.__demoEnsureOverlay = ensureOverlay;
  window.__demoSetCaption = (badge, text, color) => {
    ensureOverlay();
    const b = document.getElementById('demo-caption-badge');
    const t = document.getElementById('demo-caption-text');
    if (b) { b.textContent = badge; if (color) b.style.background = color; }
    if (t) t.textContent = text;
  };
  window.__demoMoveCursor = (x, y) => {
    ensureOverlay();
    const c = document.getElementById('demo-cursor');
    if (c) { c.style.left = `${x}px`; c.style.top = `${y}px`; }
  };
  window.__demoRipple = (x, y) => {
    ensureOverlay();
    const r = document.getElementById('demo-ripple');
    if (!r) return;
    r.style.left = `${x}px`;
    r.style.top = `${y}px`;
    r.classList.remove('active');
    void r.offsetWidth;
    r.classList.add('active');
  };
})();
"""


def prewarm():
    print("Pre-warming Cloud Run endpoints...")
    payloads = [
        {"category": "탈모 샴푸", "myBrand": "라보에이치(LABO-H)", "presetId": "hair-loss-shampoo", "mode": "ad"},
        {"category": "탈모 샴푸", "presetId": "hair-loss-shampoo", "mode": "product"},
    ]
    for p in payloads:
        req = urllib.request.Request(
            f"{APP_URL}/api/generate",
            data=json.dumps(p).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=25) as resp:
                resp.read()
                print(f"  warmed {p['mode']}/{p['presetId']}: HTTP {resp.status}")
        except Exception as e:
            print(f"  warm warning {p['mode']}: {e}")


def wait_images(page):
    page.evaluate(
        """() => Promise.all(Array.from(document.querySelectorAll('img')).map(img =>
            img.complete ? Promise.resolve() : new Promise(r => {
                img.addEventListener('load', r, { once: true });
                img.addEventListener('error', r, { once: true });
                setTimeout(r, 2000);
            })
        ))"""
    )


def set_caption(page, badge, text, color="#2563EB"):
    page.evaluate("([b, t, c]) => window.__demoSetCaption(b, t, c)", [badge, text, color])


def move_to_locator(page, locator, pause=0.55):
    locator.wait_for(state="visible", timeout=15000)
    box = locator.bounding_box()
    if box:
        x = box["x"] + box["width"] / 2
        y = box["y"] + box["height"] / 2
        page.evaluate("([x, y]) => window.__demoMoveCursor(x, y)", [x, y])
        page.wait_for_timeout(int(pause * 1000))
        return x, y
    return 960, 540


def click_with_ripple(page, locator, pause_before=0.52, pause_after=0.35):
    x, y = move_to_locator(page, locator, pause=pause_before)
    page.evaluate("([x, y]) => window.__demoRipple(x, y)", [x, y])
    locator.click()
    page.wait_for_timeout(int(pause_after * 1000))


def smooth_scroll_to_selector(page, selector, offset=-42, wait=0.95):
    page.evaluate(
        """([sel, off]) => {
            const el = document.querySelector(sel);
            if (!el) return;
            const y = Math.max(0, el.getBoundingClientRect().top + window.scrollY + off);
            window.scrollTo({ top: y, behavior: 'smooth' });
        }""",
        [selector, offset],
    )
    page.wait_for_timeout(int(wait * 1000))


def smooth_scroll_y(page, y, wait=0.85):
    page.evaluate("(top) => window.scrollTo({ top, behavior: 'smooth' })", y)
    page.wait_for_timeout(int(wait * 1000))


def hold_until(seg_start, min_duration):
    elapsed = time.monotonic() - seg_start
    rem = min_duration - elapsed
    if rem > 0:
        time.sleep(rem)


def main():
    meta = json.loads((AUDIO_DIR / "durations.json").read_text(encoding="utf-8"))
    segs = {s["id"]: s for s in meta["segments"]}

    # Clean old raw webm files
    for f in RAW_DIR.glob("*.webm"):
        f.unlink(missing_ok=True)

    prewarm()

    timeline = []
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=["--disable-dev-shm-usage", "--no-sandbox"],
        )
        context = browser.new_context(
            viewport={"width": 1920, "height": 1080},
            record_video_dir=str(RAW_DIR),
            record_video_size={"width": 1920, "height": 1080},
            locale="ko-KR",
            accept_downloads=True,
        )
        context.add_init_script(OVERLAY_INIT_JS)
        page = context.new_page()
        page.on("download", lambda d: d.save_as(str(DL_DIR / d.suggested_filename)))

        t_rec_start = time.monotonic()
        print(f"Recording live demo of {APP_URL} ...")
        page.goto(APP_URL, wait_until="networkidle", timeout=45000)
        wait_images(page)
        page.wait_for_timeout(600)
        page.evaluate("() => window.__demoEnsureOverlay()")
        t_trim = time.monotonic() - t_rec_start
        print(f"Page loaded. Trim offset: {t_trim:.2f}s")

        def begin_seg(sid, color="#2563EB"):
            s = segs[sid]
            st = time.monotonic()
            start_rel = (st - t_rec_start - t_trim) + 0.4
            set_caption(page, s["badge"], s["caption"], color)
            print(f"  [{sid}] start_rel={start_rel:.2f}s dur={s['duration']:.2f}s")
            timeline.append({
                "id": sid,
                "file": s["file"],
                "start_rel": round(start_rel, 3),
                "duration": s["duration"],
                "badge": s["badge"],
            })
            return st, s["duration"] + 2.45

        # SEG 01: Landing hero overview
        st, min_d = begin_seg("seg_01", "#2563EB")
        page.evaluate("() => window.__demoMoveCursor(960, 260)")
        page.wait_for_timeout(1200)
        move_to_locator(page, page.locator("#tab-mode-ad"), pause=0.8)
        move_to_locator(page, page.locator("#tab-mode-product"), pause=0.8)
        preset1_btn = page.locator("button", has_text="탈모 샴푸: 1위 브랜드 인용 출처 역추적").first
        move_to_locator(page, preset1_btn, pause=0.9)
        hold_until(st, min_d)

        # SEG 02: Click Preset 1 -> wait for result -> Executive Summary
        st, min_d = begin_seg("seg_02", "#059669")
        click_with_ripple(page, preset1_btn, pause_before=0.35, pause_after=0.3)
        page.wait_for_selector("#asset-studio-bar", timeout=35000)
        wait_images(page)
        page.wait_for_timeout(450)
        smooth_scroll_to_selector(page, "#asset-studio-bar", offset=-16, wait=0.9)
        page.evaluate("() => window.__demoMoveCursor(1380, 320)")
        page.wait_for_timeout(1200)
        hold_until(st, min_d)

        # SEG 03: Proof of Data (0 -> 100)
        st, min_d = begin_seg("seg_03", "#059669")
        smooth_scroll_to_selector(page, "#proof-of-data", offset=-88, wait=1.0)
        page.evaluate("() => window.__demoMoveCursor(600, 460)")
        page.wait_for_timeout(1400)
        page.evaluate("() => window.__demoMoveCursor(1280, 460)")
        page.wait_for_timeout(1400)
        hold_until(st, min_d)

        # SEG 04: 6 AI models + competitor answers + citation tab
        st, min_d = begin_seg("seg_04", "#2563EB")
        smooth_scroll_to_selector(page, "#ranking-comparison", offset=-88, wait=1.0)
        page.evaluate("() => window.__demoMoveCursor(520, 340)")
        page.wait_for_timeout(1300)
        page.evaluate("() => window.__demoMoveCursor(1380, 340)")
        page.wait_for_timeout(1300)
        smooth_scroll_to_selector(page, "#tab-citations", offset=-180, wait=0.95)
        click_with_ripple(page, page.locator("#tab-citations"), pause_before=0.55, pause_after=0.8)
        wait_images(page)
        page.evaluate("() => window.__demoMoveCursor(920, 430)")
        hold_until(st, min_d)

        # SEG 05: Copy comparison -> scroll to A/B blind test -> click button
        st, min_d = begin_seg("seg_05", "#059669")
        smooth_scroll_to_selector(page, "#copy-comparison", offset=-90, wait=1.0)
        page.evaluate("() => window.__demoMoveCursor(580, 420)")
        page.wait_for_timeout(1400)
        page.evaluate("() => window.__demoMoveCursor(1300, 420)")
        page.wait_for_timeout(1200)
        smooth_scroll_to_selector(page, "#ab-blind-test", offset=-90, wait=0.95)
        click_with_ripple(page, page.locator("#btn-run-ab-test"), pause_before=0.45, pause_after=0.4)
        page.wait_for_function(
            """() => {
                const el = document.querySelector('#ab-blind-test');
                return el && el.innerText.includes('%') && el.innerText.includes('GEO 채택');
            }""",
            timeout=25000,
        )
        page.wait_for_timeout(450)
        hold_until(st, min_d)

        # SEG 06: Hold A/B results -> scroll to content briefs & 4-week KPI
        st, min_d = begin_seg("seg_06", "#059669")
        page.evaluate("() => window.__demoMoveCursor(1240, 410)")
        page.wait_for_timeout(2000)
        smooth_scroll_to_selector(page, "#content-briefs", offset=-90, wait=1.05)
        wait_images(page)
        page.evaluate("() => window.__demoMoveCursor(760, 420)")
        page.wait_for_timeout(1800)
        page.evaluate("() => window.scrollBy({ top: 620, behavior: 'smooth' })")
        page.wait_for_timeout(1500)
        hold_until(st, min_d)

        # SEG 07: CardNews modal (Slide 1 -> Slide 2 -> Dark -> Light -> Close -> PPTX download)
        st, min_d = begin_seg("seg_07", "#EA580C")
        smooth_scroll_to_selector(page, "#asset-studio-bar", offset=-18, wait=0.85)
        click_with_ripple(page, page.locator("#btn-open-cardnews"), pause_before=0.45, pause_after=0.55)
        page.wait_for_selector("#cardnews-modal", timeout=10000)
        wait_images(page)
        page.wait_for_timeout(1800)
        slide2_btn = page.locator("#cardnews-modal button", has_text="02.").first
        click_with_ripple(page, slide2_btn, pause_before=0.45, pause_after=1.1)
        click_with_ripple(page, page.locator("#btn-theme-dark"), pause_before=0.4, pause_after=1.0)
        click_with_ripple(page, page.locator("#btn-theme-light"), pause_before=0.4, pause_after=0.8)
        click_with_ripple(page, page.locator("#btn-close-cardnews"), pause_before=0.35, pause_after=0.45)
        click_with_ripple(page, page.locator("#btn-download-pptx"), pause_before=0.4, pause_after=0.7)
        hold_until(st, min_d)

        # SEG 08: Product Spec Mode tab -> click preset -> scroll product plan
        st, min_d = begin_seg("seg_08", "#0284C7")
        smooth_scroll_y(page, 0, wait=0.85)
        click_with_ripple(page, page.locator("#tab-mode-product"), pause_before=0.45, pause_after=0.55)
        prod_preset = page.locator("button", has_text="탈모 샴푸: 2030 저자극").first
        click_with_ripple(page, prod_preset, pause_before=0.45, pause_after=0.35)
        page.wait_for_selector("#product-plan-view", timeout=35000)
        wait_images(page)
        smooth_scroll_to_selector(page, "#product-plan-view", offset=-88, wait=1.0)
        page.evaluate("() => window.__demoMoveCursor(680, 420)")
        page.wait_for_timeout(1800)
        page.evaluate("() => window.scrollBy({ top: 520, behavior: 'smooth' })")
        page.wait_for_timeout(1600)
        hold_until(st, min_d)

        # SEG 09: Clean closing hero
        st, min_d = begin_seg("seg_09", "#059669")
        smooth_scroll_y(page, 0, wait=0.95)
        page.evaluate("() => window.__demoMoveCursor(960, 260)")
        hold_until(st, min_d)

        total_trimmed = (time.monotonic() - t_rec_start) - t_trim
        video_path = page.video.path()
        context.close()
        browser.close()

    timeline_obj = {
        "app_url": APP_URL,
        "raw_video": str(video_path),
        "t_trim": round(t_trim, 3),
        "total_trimmed": round(total_trimmed, 3),
        "segments": timeline,
    }
    (RAW_DIR / "timeline.json").write_text(json.dumps(timeline_obj, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"DONE recording! raw={video_path}, t_trim={t_trim:.2f}s, trimmed_dur={total_trimmed:.2f}s")


if __name__ == "__main__":
    main()
