import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const API_KEY = process.env.GEO_GEMINI_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim();
if (!API_KEY) {
  console.error('Missing GEO_GEMINI_API_KEY / GEMINI_API_KEY');
  process.exit(1);
}

const OUT_DIR = '/home/antigravity/deliverables/custom_demo_audio';
fs.mkdirSync(OUT_DIR, { recursive: true });

const MODEL = 'gemini-3.8-flash-lite-tts';

export const SEGMENTS = [
  {
    id: 'seg_01',
    badge: '01 · INTRO',
    caption: '프리셋 대신 직접 제품 입력 → 광고 처방 & 신제품 개발 시연',
    text: '안녕하세요. 이번 시연에서는 프리셋 대신 새로운 제품을 직접 입력해, 광고 기획부터 신제품 개발까지 바로 실행해 보겠습니다.',
  },
  {
    id: 'seg_02',
    badge: '02 · 직접 입력 진단',
    caption: "카테고리 '선크림' · 브랜드 '닥터지' 직접 입력 → 즉시 분석",
    text: '먼저 광고 처방 탭에 선크림과 닥터지를 직접 입력하고 생성 버튼을 누르면, AI 모델별 사각지대와 핵심 처방이 즉시 완성됩니다.',
  },
  {
    id: 'seg_03',
    badge: '03 · 데이터 검증 & 출처',
    caption: 'Proof of Data 정량 검증 · AI 모델별 격차 · 인용 출처 분석',
    text: '프루프 오브 데이터로 데이터 반영 점수를 코드로 검증하고, 모델별 순위 격차와 실제 인용 출처 도메인까지 한눈에 파악합니다.',
  },
  {
    id: 'seg_04',
    badge: '04 · 카피 & 실시간 A/B',
    caption: '감성 vs GEO 카피 1:1 비교 → Gemini 5인 블라인드 A/B 실행',
    text: '기존 감성 카피와 지오 최적화 카피를 대조한 뒤, 다섯 개 소비자 페르소나 블라인드 에이비 테스트로 채택률 상승을 실시간 검증합니다.',
  },
  {
    id: 'seg_05',
    badge: '05 · 브랜드 광고 에셋',
    caption: '닥터지 선크림 맞춤 카드뉴스 4장(다크/라이트) & 광고 PPT 5종',
    text: '직접 입력한 브랜드도 로고와 컬러가 적용된 카드뉴스 네 장과 완성 광고 피피티 오 종으로 바로 저장할 수 있습니다.',
  },
  {
    id: 'seg_06',
    badge: '06 · 신제품 직접 입력',
    caption: "[신제품 스펙 기획] 브랜드 없이 '단백질 쉐이크' 직접 입력",
    text: '이번엔 신제품 스펙 기획 탭으로 옮겨, 브랜드명 없이 단백질 쉐이크를 직접 입력해 신제품 개발 전략을 역산해 보겠습니다.',
  },
  {
    id: 'seg_07',
    badge: '07 · 필수 스펙 & 빈틈',
    caption: '01 AI 진입 필수 스펙 3종 · 02 경쟁사 한계 vs 신제품 빈틈 기회',
    text: '상위권 AI 답변에서 뽑아낸 진입 필수 스펙 세 가지와, 기존 일 위 제품의 한계를 공략하는 신제품 빈틈 기회가 자동 도출됩니다.',
  },
  {
    id: 'seg_08',
    badge: '08 · R&D·컨셉·카드뉴스',
    caption: '03 R&D·인증 로드맵 · 04 1-Page 컨셉 시트 · 런칭 카드뉴스',
    text: '출시 전 도메인별 알앤디 인증 로드맵과 원페이지 신제품 컨셉 시트, 그리고 런칭용 카드뉴스까지 한 번에 완성됩니다.',
  },
  {
    id: 'seg_09',
    badge: '09 · OUTRO',
    caption: 'geo-ad-planner-ebhfprakvq-el.a.run.app · 출처: GenRank.com',
    text: '원하는 어떤 제품이든 직접 입력해 광고와 신제품 기획을 끝내는 지오 애드 플래너 브이투, 지금 바로 체험해 보세요.',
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

async function synthesize(text, model = MODEL) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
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
    throw new Error(`TTS HTTP ${res.status} (${model}): ${errText.slice(0, 200)}`);
  }
  const json = await res.json();
  const part = json?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  if (!part?.data) throw new Error(`TTS missing audio data (${model})`);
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

    let usedModel = MODEL;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        if (attempt === 3) usedModel = 'gemini-3.1-flash-tts-preview';
        wavBuf = await synthesize(seg.text, usedModel);
        break;
      } catch (e) {
        console.warn(`[${seg.id}] attempt ${attempt} failed: ${e.message}`);
        if (attempt === 3) throw e;
        await sleep(attempt === 1 ? 8000 : 15000);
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
      model: usedModel,
    });
    console.log(`${seg.id}: ${duration.toFixed(2)}s (${usedModel})`);
    await sleep(4500);
  }

  const outJson = { total_spoken_seconds: Number(total.toFixed(3)), segments: results };
  fs.writeFileSync(path.join(OUT_DIR, 'durations.json'), JSON.stringify(outJson, null, 2));
  console.log(`TOTAL SPOKEN DURATION: ${total.toFixed(2)}s`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
