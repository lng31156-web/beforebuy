import json
import os
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

APP_URL = os.environ.get("DEMO_URL", "http://127.0.0.1:8080")
AUDIO_DIR = Path("/home/antigravity/deliverables/custom_demo_audio")
RAW_DIR = Path("/home/antigravity/deliverables/custom_demo_raw")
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
        max-width: 1680px;
        padding: 13px 24px;
        border-radius: 999px;
        background: rgba(11, 15, 25, 0.91);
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
        <span id="demo-caption-text">GEO-Ad Planner v2 직접 입력 &amp; 신제품 개발 시연</span>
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


def move_to_locator(page, locator, pause=0.5):
    locator.wait_for(state="visible", timeout=15000)
    box = locator.bounding_box()
    if box:
        x = box["x"] + box["width"] / 2
        y = box["y"] + box["height"] / 2
        page.evaluate("([x, y]) => window.__demoMoveCursor(x, y)", [x, y])
        page.wait_for_timeout(int(pause * 1000))
        return x, y
    return 960, 540


def click_with_ripple(page, locator, pause_before=0.45, pause_after=0.3):
    x, y = move_to_locator(page, locator, pause=pause_before)
    page.evaluate("([x, y]) => window.__demoRipple(x, y)", [x, y])
    locator.click()
    page.wait_for_timeout(int(pause_after * 1000))


def smooth_scroll_to_selector(page, selector, offset=-70, wait=0.95):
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


def smooth_scroll_to_heading(page, text, offset=-85, wait=0.95):
    page.evaluate(
        """([txt, off]) => {
            const nodes = Array.from(document.querySelectorAll('#product-plan-view section, #product-plan-view h2'));
            const el = nodes.find(n => (n.textContent || '').includes(txt));
            if (!el) return;
            const y = Math.max(0, el.getBoundingClientRect().top + window.scrollY + off);
            window.scrollTo({ top: y, behavior: 'smooth' });
        }""",
        [text, offset],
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

    for f in RAW_DIR.glob("*.webm"):
        f.unlink(missing_ok=True)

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
        print(f"Recording custom products live demo of {APP_URL} ...")
        page.goto(APP_URL, wait_until="networkidle", timeout=45000)
        wait_images(page)
        page.wait_for_timeout(550)
        page.evaluate("() => window.__demoEnsureOverlay()")
        t_trim = time.monotonic() - t_rec_start
        print(f"Page loaded. Trim offset: {t_trim:.2f}s")

        def begin_seg(sid, color="#2563EB"):
            s = segs[sid]
            st = time.monotonic()
            start_rel = (st - t_rec_start - t_trim) + 0.35
            set_caption(page, s["badge"], s["caption"], color)
            print(f"  [{sid}] start_rel={start_rel:.2f}s dur={s['duration']:.2f}s")
            timeline.append({
                "id": sid,
                "file": s["file"],
                "start_rel": round(start_rel, 3),
                "duration": s["duration"],
                "badge": s["badge"],
            })
            return st, s["duration"] + 1.45

        # SEG 01: Landing hero + hover tabs + direct input bar
        st, min_d = begin_seg("seg_01", "#2563EB")
        page.evaluate("() => window.__demoMoveCursor(960, 230)")
        page.wait_for_timeout(1100)
        move_to_locator(page, page.locator("#tab-mode-ad"), pause=0.75)
        move_to_locator(page, page.locator("#tab-mode-product"), pause=0.75)
        move_to_locator(page, page.locator("#input-category"), pause=0.85)
        hold_until(st, min_d)

        # SEG 02: Type 선크림 + 닥터지 -> Click Generate -> Executive Summary
        st, min_d = begin_seg("seg_02", "#059669")
        click_with_ripple(page, page.locator("#input-category"), pause_before=0.35, pause_after=0.15)
        page.locator("#input-category").fill("")
        page.locator("#input-category").type("선크림", delay=110)
        page.wait_for_timeout(200)
        click_with_ripple(page, page.locator("#input-brand"), pause_before=0.35, pause_after=0.15)
        page.locator("#input-brand").fill("")
        page.locator("#input-brand").type("닥터지", delay=110)
        page.wait_for_timeout(200)
        click_with_ripple(page, page.locator("#btn-generate"), pause_before=0.35, pause_after=0.35)
        page.wait_for_selector("#asset-studio-bar", timeout=35000)
        wait_images(page)
        smooth_scroll_to_selector(page, "#asset-studio-bar", offset=-16, wait=0.9)
        page.evaluate("() => window.__demoMoveCursor(1380, 320)")
        hold_until(st, min_d)

        # SEG 03: Proof of Data + Ranking + Citation tab
        st, min_d = begin_seg("seg_03", "#059669")
        smooth_scroll_to_selector(page, "#proof-of-data", offset=-86, wait=0.95)
        page.evaluate("() => window.__demoMoveCursor(600, 440)")
        page.wait_for_timeout(1200)
        page.evaluate("() => window.__demoMoveCursor(1280, 440)")
        page.wait_for_timeout(1100)
        smooth_scroll_to_selector(page, "#ranking-comparison", offset=-86, wait=0.95)
        smooth_scroll_to_selector(page, "#tab-citations", offset=-190, wait=0.8)
        click_with_ripple(page, page.locator("#tab-citations"), pause_before=0.4, pause_after=0.7)
        wait_images(page)
        hold_until(st, min_d)

        # SEG 04: Copy Comparison + Live Gemini 5-persona A/B test
        st, min_d = begin_seg("seg_04", "#059669")
        smooth_scroll_to_selector(page, "#copy-comparison", offset=-88, wait=0.95)
        page.evaluate("() => window.__demoMoveCursor(960, 420)")
        page.wait_for_timeout(1300)
        smooth_scroll_to_selector(page, "#ab-blind-test", offset=-88, wait=0.9)
        click_with_ripple(page, page.locator("#btn-run-ab-test"), pause_before=0.4, pause_after=0.35)
        page.wait_for_function(
            """() => {
                const el = document.querySelector('#ab-blind-test');
                return el && el.innerText.includes('%') && el.innerText.includes('채택');
            }""",
            timeout=25000,
        )
        page.wait_for_timeout(900)
        page.evaluate("() => window.__demoMoveCursor(1240, 420)")
        hold_until(st, min_d)

        # SEG 05: Dr.G CardNews modal (Slide 1 -> Slide 2 -> Dark -> Light -> Close -> PPTX)
        st, min_d = begin_seg("seg_05", "#059669")
        smooth_scroll_to_selector(page, "#asset-studio-bar", offset=-18, wait=0.85)
        click_with_ripple(page, page.locator("#btn-open-cardnews"), pause_before=0.4, pause_after=0.55)
        page.wait_for_selector("#cardnews-modal", timeout=10000)
        wait_images(page)
        page.wait_for_timeout(1600)
        slide2_btn = page.locator("#cardnews-modal button", has_text="02.").first
        click_with_ripple(page, slide2_btn, pause_before=0.4, pause_after=1.0)
        click_with_ripple(page, page.locator("#btn-theme-dark"), pause_before=0.35, pause_after=0.9)
        click_with_ripple(page, page.locator("#btn-theme-light"), pause_before=0.35, pause_after=0.65)
        click_with_ripple(page, page.locator("#btn-close-cardnews"), pause_before=0.3, pause_after=0.4)
        click_with_ripple(page, page.locator("#btn-download-pptx"), pause_before=0.35, pause_after=0.6)
        hold_until(st, min_d)

        # SEG 06: Switch to Product Spec Mode -> type 단백질 쉐이크 -> click Generate
        st, min_d = begin_seg("seg_06", "#EA580C")
        smooth_scroll_y(page, 0, wait=0.85)
        click_with_ripple(page, page.locator("#tab-mode-product"), pause_before=0.4, pause_after=0.45)
        click_with_ripple(page, page.locator("#input-category"), pause_before=0.4, pause_after=0.15)
        page.locator("#input-category").fill("")
        page.locator("#input-category").type("단백질 쉐이크", delay=95)
        page.wait_for_timeout(200)
        click_with_ripple(page, page.locator("#btn-generate"), pause_before=0.35, pause_after=0.35)
        page.wait_for_selector("#product-plan-view", timeout=35000)
        wait_images(page)
        hold_until(st, min_d)

        # SEG 07: New Product Section 1 (AI 진입 필수 스펙) & Section 2 (경쟁사 빈틈 공략)
        st, min_d = begin_seg("seg_07", "#EA580C")
        smooth_scroll_to_heading(page, "AI 진입 필수 스펙", offset=-90, wait=0.95)
        page.evaluate("() => window.__demoMoveCursor(560, 420)")
        page.wait_for_timeout(1600)
        page.evaluate("() => window.__demoMoveCursor(1260, 420)")
        page.wait_for_timeout(1100)
        smooth_scroll_to_heading(page, "경쟁사 빈틈 공략", offset=-90, wait=1.0)
        page.evaluate("() => window.__demoMoveCursor(1240, 420)")
        hold_until(st, min_d)

        # SEG 08: Section 3 (R&D·인증 로드맵) -> Section 4 (1-Page 컨셉 시트) -> Launch CardNews
        st, min_d = begin_seg("seg_08", "#EA580C")
        smooth_scroll_to_heading(page, "출시 전 R&D", offset=-90, wait=0.95)
        page.wait_for_timeout(1400)
        smooth_scroll_to_heading(page, "04 · 1-Page", offset=-90, wait=0.95)
        page.wait_for_timeout(1500)
        smooth_scroll_to_selector(page, "#asset-studio-bar", offset=-18, wait=0.75)
        click_with_ripple(page, page.locator("#btn-open-cardnews"), pause_before=0.35, pause_after=0.55)
        page.wait_for_selector("#cardnews-modal", timeout=10000)
        wait_images(page)
        page.wait_for_timeout(1900)
        click_with_ripple(page, page.locator("#btn-close-cardnews"), pause_before=0.3, pause_after=0.35)
        hold_until(st, min_d)

        # SEG 09: Clean closing hero
        st, min_d = begin_seg("seg_09", "#059669")
        smooth_scroll_y(page, 0, wait=0.95)
        page.evaluate("() => window.__demoMoveCursor(960, 260)")
        hold_until(st, min_d)

        total_trimmed = (time.monotonic() - t_rec_start) - t_trim
        video_path = str(page.video.path())
        context.close()
        browser.close()

    timeline_obj = {
        "app_url": APP_URL,
        "raw_video": video_path,
        "t_trim": round(t_trim, 3),
        "total_trimmed": round(total_trimmed, 3),
        "segments": timeline,
    }
    (RAW_DIR / "timeline.json").write_text(json.dumps(timeline_obj, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"DONE recording! raw={video_path}, t_trim={t_trim:.2f}s, trimmed_dur={total_trimmed:.2f}s")


if __name__ == "__main__":
    main()
