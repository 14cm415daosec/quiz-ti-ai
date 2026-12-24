"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

export interface QuestionInput {
  prompt: string;
  type: "multiple_choice" | "essay" | string;
  rubric: string;
  options?: string[];
}

function toSlug(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "kuis"}-${suffix}`;
}

export async function createQuizAction(params: {
  projectId?: string;
  title: string;
  description?: string;
  questions: QuestionInput[];
}) {
  const cleanTitle = params.title.trim();
  const cleanDescription = (params.description ?? "").trim() || null;

  if (!cleanTitle) {
    return { ok: false as const, error: "Judul kuis wajib diisi." };
  }

  const normalizedQuestions = (params.questions ?? [])
    .map((q) => {
      const prompt = (q.prompt ?? "").trim();
      const rubric = (q.rubric ?? "").trim();
      const isMcq =
        q.type === "multiple_choice" || q.type === "MULTIPLE_CHOICE";
      const options = isMcq
        ? (q.options ?? []).map((opt) => opt.trim()).filter(Boolean)
        : [];

      return {
        prompt,
        rubric,
        type: isMcq ? "MULTIPLE_CHOICE" : "ESSAY",
        options,
      };
    })
    .filter((q) => q.prompt.length > 0);

  if (normalizedQuestions.length === 0) {
    return {
      ok: false as const,
      error: "Minimal isi 1 pertanyaan soal sebelum menyimpan kuis.",
    };
  }

  for (let i = 0; i < normalizedQuestions.length; i++) {
    const q = normalizedQuestions[i];
    if (!q.rubric) {
      return {
        ok: false as const,
        error: `Rubrik / kunci penilaian pada Soal #${i + 1} wajib diisi.`,
      };
    }
    if (q.type === "MULTIPLE_CHOICE" && q.options.length < 2) {
      return {
        ok: false as const,
        error: `Soal #${i + 1} (Pilihan Ganda) minimal harus memiliki 2 opsi.`,
      };
    }
  }

  try {
    const slug = toSlug(cleanTitle);

    const quiz = await prisma.quiz.create({
      data: {
        title: cleanTitle,
        description: cleanDescription,
        slug,
        ...(params.projectId ? { projectId: params.projectId } : {}),
        questions: {
          create: normalizedQuestions.map((q, index) => ({
            order: index,
            prompt: q.prompt,
            type: q.type,
            rubric: q.rubric,
            options: q.options,
          })),
        },
      },
      select: { id: true, slug: true },
    });

    revalidatePath("/");
    revalidatePath(`/quiz/${quiz.slug}`);
    revalidatePath(`/quiz/${quiz.slug}/edit`);

    return { ok: true as const, quiz };
  } catch (err) {
    console.error("Gagal membuat kuis:", err);
    return {
      ok: false as const,
      error: "Terjadi kesalahan saat menyimpan kuis baru.",
    };
  }
}

export async function deleteQuizAction(quizId: string) {
  if (!quizId) {
    return { ok: false as const, error: "ID kuis tidak valid." };
  }

  try {
    const existing = await prisma.quiz.findUnique({
      where: { id: quizId },
      select: { id: true, slug: true },
    });

    if (!existing) {
      return { ok: false as const, error: "Kuis tidak ditemukan." };
    }

    await prisma.quiz.delete({
      where: { id: quizId },
    });

    revalidatePath("/");
    revalidatePath(`/quiz/${existing.slug}`);
    revalidatePath(`/quiz/${existing.slug}/edit`);

    return { ok: true as const };
  } catch (err) {
    console.error("Gagal menghapus kuis:", err);
    return {
      ok: false as const,
      error: "Terjadi kesalahan saat menghapus kuis.",
    };
  }
}

export async function updateQuestionAction(params: {
  questionId: string;
  quizId: string;
  quizSlug: string;
  prompt: string;
  type: string;
  rubric: string;
  options?: string[];
}) {
  const { questionId, quizId, quizSlug, prompt, type, rubric, options } = params;

  const cleanPrompt = prompt.trim();
  const cleanRubric = rubric.trim();
  const isMcq = type === "multiple_choice" || type === "MULTIPLE_CHOICE";
  const normalizedType = isMcq ? "MULTIPLE_CHOICE" : "ESSAY";
  const cleanOptions = isMcq
    ? (options ?? []).map((o) => o.trim()).filter(Boolean)
    : [];

  if (!questionId || !quizId) {
    return { ok: false as const, error: "ID soal atau kuis tidak valid." };
  }
  if (!cleanPrompt) {
    return { ok: false as const, error: "Pertanyaan soal tidak boleh kosong." };
  }
  if (!cleanRubric) {
    return {
      ok: false as const,
      error: "Rubrik / kunci penilaian tidak boleh kosong.",
    };
  }
  if (normalizedType === "MULTIPLE_CHOICE" && cleanOptions.length < 2) {
    return {
      ok: false as const,
      error: "Soal pilihan ganda minimal harus memiliki 2 opsi jawaban.",
    };
  }

  try {
    const existing = await prisma.question.findFirst({
      where: {
        id: questionId,
        quizId,
      },
      select: { id: true },
    });

    if (!existing) {
      return { ok: false as const, error: "Soal tidak ditemukan." };
    }

    await prisma.question.update({
      where: { id: questionId },
      data: {
        prompt: cleanPrompt,
        type: normalizedType,
        rubric: cleanRubric,
        options: cleanOptions,
      },
    });

    revalidatePath("/");
    revalidatePath(`/quiz/${quizSlug}`);
    revalidatePath(`/quiz/${quizSlug}/edit`);

    return { ok: true as const };
  } catch (err) {
    console.error("Gagal memperbarui soal:", err);
    return {
      ok: false as const,
      error: "Terjadi kesalahan saat menyimpan perubahan soal.",
    };
  }
}