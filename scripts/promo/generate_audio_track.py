"""
100.0초(1분 40초) 124 BPM 현대적 테크 런칭 일렉트로닉 BGM + UI/트랜지션 SFX 합성기
순수 Python 표준 라이브러리만 사용하여 클리핑 없는 44.1kHz 16-bit 스테레오 WAV 생성
"""
import math
import os
import random
import struct
import wave

SR = 44100
DURATION = 100.0
N = int(SR * DURATION)
BPM = 124.0
BEAT = 60.0 / BPM
OUT_PATH = "/home/antigravity/deliverables/assets/soundtrack.wav"

# Am - F - C - G chord progression (MIDI notes)
CHORDS = [
    [57, 60, 64, 67],  # Am7
    [53, 57, 60, 64],  # Fmaj7
    [48, 52, 55, 60],  # Cmaj
    [55, 59, 62, 65],  # G7
]
BASS_ROOTS = [33, 29, 36, 31]  # A1, F1, C2, G1

SCENE_CUTS = [8.0, 17.0, 27.0, 39.0, 50.0, 61.0, 75.0, 85.0, 93.0]
CLICK_TIMES = [29.0, 32.5, 52.0, 77.5]
CHIME_TIMES = [46.0, 57.2, 70.0, 95.0]


def midi_to_hz(m):
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def main():
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    left = [0.0] * N
    right = [0.0] * N
    rng = random.Random(2027)

    # 1. Warm evolving pad chords + sidechain feel + bass + arpeggio
    bar_len = BEAT * 4.0
    total_bars = int(DURATION / bar_len) + 2

    for bar in range(total_bars):
        t0 = bar * bar_len
        if t0 >= DURATION:
            break
        chord = CHORDS[bar % 4]
        bass_hz = midi_to_hz(BASS_ROOTS[bar % 4])
        # Determine energy curve
        if t0 < 8.0:
            pad_amp, bass_amp, arp_amp, kick_on, hat_on, snare_on = 0.09, 0.10, 0.0, False, False, False
        elif t0 < 17.0:
            pad_amp, bass_amp, arp_amp, kick_on, hat_on, snare_on = 0.11, 0.14, 0.05, True, False, False
        elif t0 < 61.0:
            pad_amp, bass_amp, arp_amp, kick_on, hat_on, snare_on = 0.12, 0.19, 0.09, True, True, True
        elif t0 < 75.0:
            # Visual Climax peak energy
            pad_amp, bass_amp, arp_amp, kick_on, hat_on, snare_on = 0.14, 0.22, 0.12, True, True, True
        elif t0 < 93.0:
            pad_amp, bass_amp, arp_amp, kick_on, hat_on, snare_on = 0.12, 0.18, 0.09, True, True, True
        else:
            pad_amp, bass_amp, arp_amp, kick_on, hat_on, snare_on = 0.11, 0.10, 0.04, False, False, False

        i0 = int(t0 * SR)
        i1 = min(N, int((t0 + bar_len) * SR))
        freqs = [midi_to_hz(m) for m in chord]

        # Pad render (with gentle beat pump)
        two_pi = 2.0 * math.pi
        for i in range(i0, i1):
            t = i / SR
            local_t = t - t0
            env = min(1.0, local_t / 0.18) * min(1.0, (bar_len - local_t) / 0.22)
            beat_phase = (t % BEAT) / BEAT
            pump = 0.65 + 0.35 * min(1.0, beat_phase / 0.35) if kick_on else 1.0
            s_l = 0.0
            s_r = 0.0
            for idx, f in enumerate(freqs):
                det = 1.0 + (idx - 1.5) * 0.0022
                v_l = math.sin(two_pi * f * det * t) + 0.25 * math.sin(two_pi * f * 2.0 * det * t)
                v_r = math.sin(two_pi * f * (2.0 - det) * t) + 0.25 * math.sin(two_pi * f * 2.0 * (2.0 - det) * t)
                s_l += v_l
                s_r += v_r
            g = (pad_amp * 0.25) * env * pump
            left[i] += s_l * g
            right[i] += s_r * g

        # Bass 8th-note groove
        eighth = BEAT * 0.5
        for step in range(8):
            bt0 = t0 + step * eighth
            if bt0 >= DURATION:
                break
            bi0 = int(bt0 * SR)
            bi1 = min(N, int((bt0 + eighth * 0.88) * SR))
            accent = 1.0 if step % 2 == 0 else 0.72
            for i in range(bi0, bi1):
                lt = (i - bi0) / SR
                env = math.exp(-lt * 6.5) * min(1.0, lt / 0.008)
                val = (math.sin(two_pi * bass_hz * lt) + 0.35 * math.sin(two_pi * bass_hz * 2.0 * lt)) * bass_amp * accent * env
                left[i] += val
                right[i] += val

        # 16th-note synth arpeggio
        if arp_amp > 0:
            sixteenth = BEAT * 0.25
            arp_notes = [m + 12 for m in chord]
            pattern = [0, 1, 2, 3, 2, 1, 3, 2]
            for step in range(16):
                at0 = t0 + step * sixteenth
                if at0 >= DURATION:
                    break
                note_hz = midi_to_hz(arp_notes[pattern[step % len(pattern)]])
                ai0 = int(at0 * SR)
                ai1 = min(N, int((at0 + sixteenth * 0.95) * SR))
                pan = 0.32 + 0.36 * (step % 4) / 3.0
                for i in range(ai0, ai1):
                    lt = (i - ai0) / SR
                    env = math.exp(-lt * 16.0) * min(1.0, lt / 0.004)
                    osc = math.sin(two_pi * note_hz * lt) + 0.3 * math.sin(two_pi * note_hz * 3.0 * lt)
                    v = osc * arp_amp * env
                    left[i] += v * (1.0 - pan)
                    right[i] += v * pan

        # Drums: kick, snare, offbeat hi-hat
        for beat_idx in range(4):
            kt0 = t0 + beat_idx * BEAT
            if kt0 >= DURATION:
                break
            if kick_on:
                ki0 = int(kt0 * SR)
                ki1 = min(N, int((kt0 + 0.24) * SR))
                phase = 0.0
                for i in range(ki0, ki1):
                    lt = (i - ki0) / SR
                    freq = 48.0 + 130.0 * math.exp(-lt * 26.0)
                    phase += two_pi * freq / SR
                    env = math.exp(-lt * 13.0)
                    v = math.sin(phase) * env * 0.40
                    left[i] += v
                    right[i] += v

            if snare_on and beat_idx in (1, 3):
                si0 = int(kt0 * SR)
                si1 = min(N, int((kt0 + 0.16) * SR))
                for i in range(si0, si1):
                    lt = (i - si0) / SR
                    noise = (rng.random() * 2.0 - 1.0)
                    body = math.sin(two_pi * 190.0 * lt) * math.exp(-lt * 28.0)
                    env = math.exp(-lt * 22.0)
                    v = (noise * 0.14 + body * 0.11) * env
                    left[i] += v * 0.96
                    right[i] += v * 1.04

            if hat_on:
                ht0 = kt0 + BEAT * 0.5
                if ht0 < DURATION:
                    hi0 = int(ht0 * SR)
                    hi1 = min(N, int((ht0 + 0.06) * SR))
                    prev = 0.0
                    for i in range(hi0, hi1):
                        lt = (i - hi0) / SR
                        raw = rng.random() * 2.0 - 1.0
                        hp = raw - prev
                        prev = raw
                        v = hp * math.exp(-lt * 65.0) * 0.05
                        left[i] += v * 0.85
                        right[i] += v * 1.15

    # 2. Scene transition risers & sub-impact hits
    two_pi = 2.0 * math.pi
    for ct in SCENE_CUTS:
        # 0.48s riser sweep before cut
        r0 = max(0, int((ct - 0.48) * SR))
        r1 = min(N, int(ct * SR))
        rlen = max(1, r1 - r0)
        for i in range(r0, r1):
            p = (i - r0) / rlen
            noise = rng.random() * 2.0 - 1.0
            sweep = math.sin(two_pi * (220.0 + 1800.0 * p * p) * ((i - r0) / SR))
            v = (noise * 0.08 + sweep * 0.07) * (p * p)
            left[i] += v * (0.7 + 0.3 * p)
            right[i] += v * (1.0 - 0.3 * p)
        # Punchy sub impact right on cut
        h0 = int(ct * SR)
        h1 = min(N, int((ct + 0.45) * SR))
        phase = 0.0
        for i in range(h0, h1):
            lt = (i - h0) / SR
            freq = 36.0 + 110.0 * math.exp(-lt * 16.0)
            phase += two_pi * freq / SR
            v = math.sin(phase) * math.exp(-lt * 7.5) * 0.34
            left[i] += v
            right[i] += v

    # 3. Crisp UI click SFX
    for ut in CLICK_TIMES:
        ci0 = int(ut * SR)
        ci1 = min(N, int((ut + 0.07) * SR))
        for i in range(ci0, ci1):
            lt = (i - ci0) / SR
            v = (math.sin(two_pi * 1450.0 * lt) * math.exp(-lt * 90.0) + math.sin(two_pi * 2400.0 * lt) * math.exp(-lt * 120.0)) * 0.16
            left[i] += v
            right[i] += v

    # 4. Positive achievement chime bells (100pt, 80%, climax, outro)
    for ch_t in CHIME_TIMES:
        for offset, hz in [(0.0, 523.25), (0.08, 659.25), (0.16, 783.99), (0.24, 1046.5)]:
            ci0 = int((ch_t + offset) * SR)
            ci1 = min(N, int((ch_t + offset + 0.65) * SR))
            for i in range(ci0, ci1):
                lt = (i - ci0) / SR
                v = (math.sin(two_pi * hz * lt) + 0.2 * math.sin(two_pi * hz * 2.0 * lt)) * math.exp(-lt * 5.2) * 0.11
                left[i] += v
                right[i] += v

    # 5. Global fade-in (0.4s) & fade-out (2.6s) + peak normalize to -1.5 dBFS
    fade_in = int(0.4 * SR)
    fade_out = int(2.6 * SR)
    for i in range(fade_in):
        g = i / fade_in
        left[i] *= g
        right[i] *= g
    for i in range(N - fade_out, N):
        g = (N - 1 - i) / fade_out
        left[i] *= g
        right[i] *= g

    peak = max(max(abs(x) for x in left), max(abs(x) for x in right), 1e-6)
    target = 0.84  # ~ -1.5 dBFS
    scale = target / peak

    buf = bytearray(N * 4)
    for i in range(N):
        lv = max(-32767, min(32767, int(left[i] * scale * 32767.0)))
        rv = max(-32767, min(32767, int(right[i] * scale * 32767.0)))
        struct.pack_into("<hh", buf, i * 4, lv, rv)

    with wave.open(OUT_PATH, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(buf)

    size_mb = os.path.getsize(OUT_PATH) / (1024 * 1024)
    print(f"Generated soundtrack: {OUT_PATH} ({DURATION:.1f}s, {SR}Hz stereo, {size_mb:.2f} MB)")


if __name__ == "__main__":
    main()
