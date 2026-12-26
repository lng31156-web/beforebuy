import json
import subprocess
from pathlib import Path

RAW_DIR = Path("/home/antigravity/deliverables/demo_video_raw")
BGM_PATH = Path("/home/antigravity/deliverables/assets/soundtrack.wav")
OUT_MP4 = Path("/home/antigravity/deliverables/GEO-Ad_Planner_Live_Demo_Walkthrough_90s.mp4")


def main():
    tl = json.loads((RAW_DIR / "timeline.json").read_text(encoding="utf-8"))
    raw_video = tl["raw_video"]
    t_trim = float(tl["t_trim"])
    total_trimmed = float(tl["total_trimmed"])
    segs = tl["segments"]

    # Build ffmpeg inputs:
    # 0: raw webm video
    # 1..N: narration wav clips
    # N+1: gentle background music soundtrack.wav
    cmd = ["ffmpeg", "-y", "-ss", f"{t_trim:.3f}", "-i", raw_video]
    for s in segs:
        cmd.extend(["-i", s["file"]])
    has_bgm = BGM_PATH.exists()
    if has_bgm:
        cmd.extend(["-i", str(BGM_PATH)])

    filter_parts = []
    mix_labels = []
    for idx, s in enumerate(segs, start=1):
        delay_ms = max(0, int(round(float(s["start_rel"]) * 1000)))
        lbl = f"a{idx}"
        filter_parts.append(
            f"[{idx}:a]aresample=44100,aformat=channel_layouts=stereo,volume=1.08,adelay={delay_ms}|{delay_ms}[{lbl}]"
        )
        mix_labels.append(f"[{lbl}]")

    if has_bgm:
        bgm_idx = len(segs) + 1
        fade_start = max(0.0, total_trimmed - 2.2)
        filter_parts.append(
            f"[{bgm_idx}:a]atrim=0:{total_trimmed:.3f},asetpts=PTS-STARTPTS,"
            f"aresample=44100,aformat=channel_layouts=stereo,"
            f"volume=0.065,afade=t=in:st=0:d=1.0,afade=t=out:st={fade_start:.3f}:d=2.2[bgm]"
        )
        mix_labels.append("[bgm]")

    n_mix = len(mix_labels)
    filter_parts.append(
        f"{''.join(mix_labels)}amix=inputs={n_mix}:duration=longest:normalize=0,"
        f"alimiter=limit=0.95,atrim=0:{total_trimmed:.3f}[aout]"
    )
    filter_complex = ";".join(filter_parts)

    cmd.extend([
        "-filter_complex", filter_complex,
        "-map", "0:v:0",
        "-map", "[aout]",
        "-t", f"{total_trimmed:.3f}",
        "-vf", "scale=1920:1080:flags=lanczos,fps=30,format=yuv420p",
        "-c:v", "libx264",
        "-crf", "19",
        "-preset", "medium",
        "-movflags", "+faststart",
        "-c:a", "aac",
        "-b:a", "192k",
        "-ar", "44100",
        "-ac", "2",
        str(OUT_MP4),
    ])

    print(f"Muxing {OUT_MP4} (trim={t_trim:.2f}s, dur={total_trimmed:.2f}s, bgm={has_bgm}) ...")
    subprocess.run(cmd, check=True)
    size_mb = OUT_MP4.stat().st_size / (1024 * 1024)
    print(f"DONE: {OUT_MP4} ({size_mb:.2f} MB)")


if __name__ == "__main__":
    main()
