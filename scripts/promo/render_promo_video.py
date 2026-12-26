"""
4-워커 병렬 Playwright + ffmpeg 파이프 렌더링 스크립트
- 1920x1080, 24fps, 정확히 100.0초 (2,400 프레임)
- 로컬 HTTP 서버로 assets/ 안전 서빙
- 무손실 concat + soundtrack.wav AAC 192kbps 먹싱
"""
import functools
import http.server
import multiprocessing as mp
import os
import shutil
import socketserver
import subprocess
import sys
import threading
import time
from playwright.sync_api import sync_playwright

FPS = 24
DURATION = 100.0
TOTAL_FRAMES = int(FPS * DURATION)  # 2400
WIDTH = 1920
HEIGHT = 1080
WORKERS = 4

STAGE_DIR = "/home/antigravity/scripts/promo"
ASSETS_DIR = "/home/antigravity/deliverables/assets"
TMP_DIR = "/home/antigravity/deliverables/tmp_segments"
AUDIO_PATH = os.path.join(ASSETS_DIR, "soundtrack.wav")
OUT_MP4 = "/home/antigravity/deliverables/GEO-Ad_Planner_Promo_Demo_100s.mp4"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        if path.startswith("/assets/"):
            return os.path.join(ASSETS_DIR, path[len("/assets/"):])
        return os.path.join(STAGE_DIR, path.lstrip("/"))

    def log_message(self, format, *args):
        pass


class ReuseThreadingServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


def start_server():
    server = ReuseThreadingServer(("127.0.0.1", 0), QuietHandler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, port


def render_segment(args):
    worker_id, f_start, f_end, port, seg_path = args
    count = f_end - f_start
    url = f"http://127.0.0.1:{port}/promo_stage.html"

    ffmpeg_cmd = [
        "ffmpeg", "-y",
        "-f", "image2pipe",
        "-vcodec", "mjpeg",
        "-framerate", str(FPS),
        "-i", "-",
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "20",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        seg_path,
    ]
    proc = subprocess.Popen(
        ffmpeg_cmd,
        stdin=subprocess.PIPE,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
    )

    t0 = time.time()
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=["--disable-dev-shm-usage", "--disable-gpu", "--no-sandbox"],
        )
        page = browser.new_page(viewport={"width": WIDTH, "height": HEIGHT}, device_scale_factor=1)
        page.goto(url, wait_until="networkidle", timeout=30000)
        # Ensure all images are fully decoded
        page.evaluate(
            """() => Promise.all(Array.from(document.querySelectorAll('img')).map(img =>
                img.complete ? Promise.resolve() : new Promise(r => {
                    img.onload = r; img.onerror = r; setTimeout(r, 3000);
                })
            ))"""
        )

        for idx in range(f_start, f_end):
            t_sec = idx / float(FPS)
            page.evaluate(f"window.__renderAt({t_sec:.4f})")
            jpg = page.screenshot(type="jpeg", quality=92, animations="disabled")
            proc.stdin.write(jpg)
            if (idx - f_start + 1) % 150 == 0 or idx == f_end - 1:
                done = idx - f_start + 1
                print(f"[Worker {worker_id}] {done}/{count} frames ({time.time() - t0:.1f}s)", flush=True)

        browser.close()

    proc.stdin.close()
    err = proc.stderr.read().decode("utf-8", errors="ignore")
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"ffmpeg worker {worker_id} failed ({rc}): {err[-500:]}")
    return seg_path


def main():
    if os.path.exists(TMP_DIR):
        shutil.rmtree(TMP_DIR)
    os.makedirs(TMP_DIR, exist_ok=True)

    server, port = start_server()
    print(f"Serving promo stage at http://127.0.0.1:{port}/promo_stage.html")

    chunk = TOTAL_FRAMES // WORKERS
    jobs = []
    for w in range(WORKERS):
        f_start = w * chunk
        f_end = TOTAL_FRAMES if w == WORKERS - 1 else (w + 1) * chunk
        seg_path = os.path.join(TMP_DIR, f"seg_{w}.mp4")
        jobs.append((w, f_start, f_end, port, seg_path))

    t_start = time.time()
    try:
        with mp.Pool(processes=WORKERS) as pool:
            seg_paths = pool.map(render_segment, jobs)
    finally:
        server.shutdown()

    concat_list = os.path.join(TMP_DIR, "concat.txt")
    with open(concat_list, "w", encoding="utf-8") as f:
        for sp in seg_paths:
            f.write(f"file '{sp}'\n")

    print("Concatenating segments & muxing soundtrack.wav ...")
    mux_cmd = [
        "ffmpeg", "-y",
        "-f", "concat", "-safe", "0", "-i", concat_list,
        "-i", AUDIO_PATH,
        "-c:v", "copy",
        "-c:a", "aac", "-b:a", "192k", "-ar", "44100", "-ac", "2",
        "-shortest",
        "-movflags", "+faststart",
        OUT_MP4,
    ]
    res = subprocess.run(mux_cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print(res.stderr, file=sys.stderr)
        sys.exit(1)

    shutil.rmtree(TMP_DIR, ignore_errors=True)
    size_mb = os.path.getsize(OUT_MP4) / (1024 * 1024)
    print(f"DONE: {OUT_MP4} ({size_mb:.2f} MB) in {time.time() - t_start:.1f}s")


if __name__ == "__main__":
    main()
