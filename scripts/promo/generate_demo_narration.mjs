import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const API_KEY = process.env.GEO_GEMINI_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim();
if (!API_KEY) {
  console.error('Missing GEO_GEMINI_API_KEY / GEMINI_API_KEY');
  process.exit(1);
}

const OUT_DIR = '/home/antigravity/deliverables/demo_audio';
fs.mkdirSync(OUT_DIR, { recursive: true });

const MODEL = 'gemini-2.5-flash-preview-tts';

export const SEGMENTS = [
  {
    id: 'seg_01',
    badge: '01 · INTRO',
    caption: 'GenRank.com API v2 기반 AI 추천 역설계 · 완성 광고 스튜디오',
    text: '안녕하세요. GenRank.com 데이터로 AI 추천 완성 광고를 만드는 지오 애드 플래너 실제 시연입니다.',
  },
  {
    id: 'seg_02',
    badge: '02 · 원클릭 진단',
    caption: '로그인 없이 탈모 샴푸(라보에이치) 클릭 → AI 6곳 즉시 진단',
    text: '로그인 없이 탈모 샴푸 프리셋을 누르면, AI 여섯 곳의 언급률과 사각지대 격차가 즉시 진단됩니다.',
  },
  {
    id: 'seg_03',
    badge: '03 · PROOF OF DATA',
    caption: '코드 기반 자동 검증: 일반 AI 0점 vs GenRank 연동 100점',
    text: '프루프 오브 데이터에서는 코드 기반 검증으로 일반 AI 영 점 대비 백 점의 차이를 보여줍니다.',
  },
  {
    id: 'seg_04',
    badge: '04 · AI 6곳 & 인용 출처',
    caption: '한국 AI 6곳 순위 · 1위 답변 원문 · 인용 도메인 비중 한눈에',
    text: 'AI 여섯 곳의 순위와 일 위 경쟁사 답변 원문, 글로우픽과 네이버 블로그 등 인용 출처까지 한눈에 봅니다.',
  },
  {
    id: 'seg_05',
    badge: '05 · 카피 & A/B 실행',
    caption: '감성 카피 vs GEO 카피 1:1 비교 → 5인 블라인드 A/B 실행',
    text: '기존 감성 카피와 지오 카피를 근거 뱃지와 비교하고, 바로 아래 오 인 블라인드 테스트를 실행합니다.',
  },
  {
    id: 'seg_06',
    badge: '06 · A/B 결과 & 4주 KPI',
    caption: 'GEO 채택률 80%(+60%p) 상승 · 도메인 브리프 & 4주 추적 KPI',
    text: '지오 카피 채택률이 팔십 퍼센트로 상승했고, 도메인별 콘텐츠 브리프와 사 주 추적 지표도 자동 생성됩니다.',
  },
  {
    id: 'seg_07',
    badge: '07 · 완성 광고 스튜디오',
    caption: '브랜드 로고·철학 카드뉴스 4장(다크/라이트) & PPT 5종 저장',
    text: '브랜드 로고와 철학이 담긴 카드뉴스 네 장을 다크와 라이트 테마로 보고, 광고 피피티 오 종도 바로 저장합니다.',
  },
  {
    id: 'seg_08',
    badge: '08 · 신제품 스펙 기획',
    caption: '브랜드명 없이 AI 추천 1위 조건으로 필수 스펙 · 빈틈 역산',
    text: '신제품 모드에서는 브랜드 없이도 AI 추천 일 위 조건에서 역산한 필수 스펙과 빈틈 전략을 설계합니다.',
  },
  {
    id: 'seg_09',
    badge: '09 · OUTRO',
    caption: 'geo-ad-planner-ebhfprakvq-el.a.run.app · 출처: GenRank.com',
    text: 'GenRank.com 기반 지오 애드 플래너 브이투, 배포 주소에서 로그인 없이 지금 체험해 보세요.',
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function pcmToWav(pcmBuf, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuf.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuf.length, 40);
  return Buffer.concat([header, pcmBuf]);
}

function getDuration(wavPath) {
  const out = execFileSync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    wavPath,
  ], { encoding: 'utf8' }).trim();
  return Number.parseFloat(out);
}

function trimSilence(rawPath, outPath) {
  execFileSync('ffmpeg', [
    '-y', '-i', rawPath,
    '-af', 'silenceremove=start_periods=1:start_threshold=-40dB:stop_periods=-1:stop_duration=0.35:stop_threshold=-40dB,atempo=1.08',
    outPath,
  ], { stdio: 'ignore' });
}

async function synthesize(text) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': API_KEY,
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`TTS HTTP ${res.status} (${MODEL}): ${errText.slice(0, 200)}`);
  }
  const json = await res.json();
  const part = json?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  if (!part?.data) {
    throw new Error(`TTS missing audio data (${MODEL})`);
  }
  const rawBuf = Buffer.from(part.data, 'base64');
  const mime = part.mimeType || '';
  if (mime.includes('wav')) return rawBuf;
  const rateMatch = mime.match(/rate=(\d+)/);
  const sampleRate = rateMatch ? Number.parseInt(rateMatch[1], 10) : 24000;
  return pcmToWav(rawBuf, sampleRate);
}

async function main() {
  const results = [];
  let total = 0;

  for (const seg of SEGMENTS) {
    const rawPath = path.join(OUT_DIR, `${seg.id}_raw.wav`);
    const wavPath = path.join(OUT_DIR, `${seg.id}.wav`);
    let wavBuf = null;

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        wavBuf = await synthesize(seg.text);
        break;
      } catch (e) {
        console.warn(`[${seg.id}] attempt ${attempt} failed: ${e.message}`);
        if (attempt === 3) throw e;
        await sleep(attempt === 1 ? 6500 : 12000);
      }
    }

    fs.writeFileSync(rawPath, wavBuf);
    trimSilence(rawPath, wavPath);
    fs.unlinkSync(rawPath);

    const duration = getDuration(wavPath);
    if (!Number.isFinite(duration) || duration <= 2.0) {
      throw new Error(`Invalid duration for ${seg.id}: ${duration}`);
    }
    total += duration;
    results.push({
      id: seg.id,
      badge: seg.badge,
      caption: seg.caption,
      text: seg.text,
      file: wavPath,
      duration: Number(duration.toFixed(3)),
      model: MODEL,
    });
    console.log(`${seg.id}: ${duration.toFixed(2)}s (${MODEL})`);
    await sleep(1200);
  }

  const outJson = { total_spoken_seconds: Number(total.toFixed(3)), segments: results };
  fs.writeFileSync(path.join(OUT_DIR, 'durations.json'), JSON.stringify(outJson, null, 2));
  console.log(`TOTAL SPOKEN DURATION: ${total.toFixed(2)}s`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
