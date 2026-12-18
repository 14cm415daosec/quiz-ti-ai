import { GoogleGenAI, Type, Schema } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const MODELS_TO_TRY = ["gemini-3.5-flash-lite"];

export interface GradeResult {
  score: number;
  feedback: string;
}

const gradeResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    score: {
      type: Type.INTEGER,
      description:
        "Skor jawaban antara 0 sampai 100 berdasarkan rubrik penilaian.",
    },
    feedback: {
      type: Type.STRING,
      description:
        "Penjelasan dan umpan balik dalam bahasa Indonesia yang ramah, jelas, dan membangun untuk membantu mahasiswa Teknik Informatika memahami konsepnya.",
    },
  },
  required: ["score", "feedback"],
};

function isRetryableError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err);
  return (
    message.includes("503") ||
    message.includes("UNAVAILABLE") ||
    message.includes("429") ||
    message.includes("high demand")
  );
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function gradeAnswerWithAI(params: {
  questionPrompt: string;
  questionType: string;
  rubric: string;
  userAnswer: string;
}): Promise<GradeResult> {
  const { questionPrompt, questionType, rubric, userAnswer } = params;

  const prompt = `
Kamu adalah asisten dosen dan mentor Teknik Informatika yang sabar, objektif, dan suportif.
Tugasmu adalah menilai jawaban mahasiswa berdasarkan pertanyaan dan rubrik/kunci penilaian berikut.

Tipe Soal: ${questionType}
Pertanyaan:
${questionPrompt}

Rubrik / Kunci Penilaian:
${rubric}

Jawaban Mahasiswa:
${userAnswer}

Instruksi penilaian:
1. Anggap "Rubrik / Kunci Penilaian" sebagai acuan utama dan mutlak dari mentor. Jika jawaban peserta sesuai dengan kunci/rubrik yang diberikan (termasuk pilihan opsi yang ditetapkan benar), berikan skor tinggi/penuh meskipun ada perbedaan kecil pada spasi, tanda baca, atau penulisan istilah umum.
2. Berikan skor integer dari 0 sampai 100 secara adil sesuai ketepatan konsep, logika, dan kelengkapan jawaban terhadap rubrik.
3. Tulis umpan balik yang jelas: sebutkan bagian yang sudah tepat, perbaiki miskonsepsi jika ada, dan beri contoh/penjelasan singkat agar mahasiswa makin paham.
`.trim();

  let rawText: string | undefined;
  let lastError: unknown;

  for (const model of MODELS_TO_TRY) {
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: gradeResponseSchema,
            temperature: 0.2,
          },
        });

        rawText = response.text;
        if (rawText) break;
      } catch (err) {
        lastError = err;
        if (isRetryableError(err) && attempt < 4) {
          await sleep(1500 * attempt);
          continue;
        }
        throw err;
      }
    }
    if (rawText) break;
  }

  if (!rawText) {
    throw lastError ?? new Error("Respons kosong dari Gemini AI");
  }

  const parsed = JSON.parse(rawText) as GradeResult;
  const boundedScore = Math.max(0, Math.min(100, Math.round(parsed.score)));

  return {
    score: boundedScore,
    feedback: parsed.feedback,
  };
}