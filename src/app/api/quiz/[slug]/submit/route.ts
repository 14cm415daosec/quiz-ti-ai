  import { NextResponse } from "next/server";
  import { GoogleGenAI, Type } from "@google/genai";
  import { prisma } from "@/lib/prisma";
  import { cleanupExpiredSubmissions } from "@/lib/cleanup-submissions";

  const ai = new GoogleGenAI({});

  interface PerQuestionResult {
    questionId: string;
    score: number;
    feedback: string;
  }

  export async function POST(
    req: Request,
    context: { params: Promise<{ slug: string }> }
  ) {
    try {
      const { slug } = await context.params;
      const body = await req.json();

      const studentName =
        typeof body?.participantName === "string" && body.participantName.trim()
          ? body.participantName.trim()
          : "Peserta";
      const answers: Record<string, string> =
        body?.answers && typeof body.answers === "object" ? body.answers : {};

      const quiz = await prisma.quiz.findUnique({
        where: { slug },
        include: {
          questions: {
            orderBy: { order: "asc" },
          },
        },
      });

      if (!quiz) {
        return NextResponse.json(
          { ok: false, error: "Kuis tidak ditemukan." },
          { status: 404 }
        );
      }

      if (!process.env.GEMINI_API_KEY) {
        return NextResponse.json(
          {
            ok: false,
            error: "GEMINI_API_KEY belum dikonfigurasi di environment.",
          },
          { status: 500 }
        );
      }

      const detailPrompt = quiz.questions
        .map((q, idx) => {
          const userAnswer = (answers[q.id] ?? "").trim() || "(Kosong)";
          return [
            `questionId: ${q.id}`,
            `Soal #${idx + 1} (${q.type}): ${q.prompt}`,
            `Rubrik / Kunci: ${q.rubric}`,
            `Jawaban Peserta: ${userAnswer}`,
          ].join("\n");
        })
        .join("\n\n");

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: [
          "Nilai jawaban peserta secara ketat sesuai rubrik/kunci tiap soal.",
          "Beri skor 0 sampai 100 untuk setiap soal, dan tulis feedback singkat maksimal 1-2 kalimat dalam bahasa Indonesia tanpa markdown tebal/heading.",
          "Gunakan tepat questionId yang diberikan.",
          "",
          `Peserta: ${studentName}`,
          `Kuis: ${quiz.title}`,
          "",
          detailPrompt,
        ].join("\n"),
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              results: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    questionId: { type: Type.STRING },
                    score: { type: Type.INTEGER },
                    feedback: { type: Type.STRING },
                  },
                  required: ["questionId", "score", "feedback"],
                },
              },
            },
            required: ["results"],
          },
        },
      });

      const rawText = (response.text ?? "{}")
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

      const parsed = JSON.parse(rawText) as { results?: PerQuestionResult[] };
      const resultMap: Record<string, { score: number; feedback: string }> = {};

      for (const q of quiz.questions) {
        const found = parsed.results?.find((r) => r.questionId === q.id);
        const clampedScore =
          typeof found?.score === "number"
            ? Math.max(0, Math.min(100, Math.round(found.score)))
            : 0;
        resultMap[q.id] = {
          score: clampedScore,
          feedback:
            found?.feedback?.trim() ||
            "Evaluasi selesai diproses sesuai rubrik.",
        };
      }

      const scores = Object.values(resultMap).map((r) => r.score);
      const totalScore =
        scores.length > 0
          ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
          : 0;

      await prisma.$transaction(async (tx) => {
        const createdSubmission = await tx.submission.create({
          data: {
            quizId: quiz.id,
            studentName,
            totalScore,
          },
        });

        if (quiz.questions.length > 0) {
          await tx.answer.createMany({
            data: quiz.questions.map((q) => {
              const item = resultMap[q.id];
              return {
                submissionId: createdSubmission.id,
                questionId: q.id,
                userAnswer: (answers[q.id] ?? "").trim(),
                score: item.score,
                aiFeedback: item.feedback,
              };
            }),
          });
        }
      });

      await cleanupExpiredSubmissions();

      return NextResponse.json({
        ok: true,
        averageScore: totalScore,
        resultsByQuestion: resultMap,
      });
    } catch (err) {
      console.error("Gagal memproses pengiriman jawaban:", err);
      return NextResponse.json(
        {
          ok: false,
          error: "Terjadi kesalahan saat menilai jawaban dengan AI.",
        },
        { status: 500 }
      );
    }
  }