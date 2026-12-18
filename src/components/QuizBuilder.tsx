"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createQuizAction, type QuestionInput } from "@/app/actions";
import { CopyQuizLink } from "@/components/CopyQuizLink";

interface DraftQuestion {
  id: string;
  type: "multiple_choice" | "essay";
  prompt: string;
  rubric: string;
  options: string[];
}

export function QuizBuilder() {
  const router = useRouter();
  const nextSeqRef = useRef(2);

  function makeDraftQuestion(seq: number): DraftQuestion {
    return {
      id: `draft-${seq}`,
      type: "essay",
      prompt: "",
      rubric: "",
      options: ["", ""],
    };
  }

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState<DraftQuestion[]>(() => [
    makeDraftQuestion(1),
  ]);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [createdSlug, setCreatedSlug] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function addQuestion() {
    setError(null);
    const seq = nextSeqRef.current++;
    setQuestions((prev) => [...prev, makeDraftQuestion(seq)]);
  }

  function removeQuestion(id: string) {
    setError(null);
    setQuestions((prev) =>
      prev.length <= 1 ? prev : prev.filter((q) => q.id !== id)
    );
  }

  function updateQuestion(
    id: string,
    patch: Partial<Pick<DraftQuestion, "type" | "prompt" | "rubric" | "options">>
  ) {
    setError(null);
    setSuccessMsg(null);
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        const next = { ...q, ...patch };
        if (
          patch.type === "multiple_choice" &&
          (!next.options || next.options.length < 2)
        ) {
          next.options = ["", ""];
        }
        return next;
      })
    );
  }

  function updateOption(questionId: string, optIndex: number, value: string) {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== questionId) return q;
        const nextOptions = [...q.options];
        nextOptions[optIndex] = value;
        return { ...q, options: nextOptions };
      })
    );
  }

  function addOption(questionId: string) {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === questionId ? { ...q, options: [...q.options, ""] } : q
      )
    );
  }

  function removeOption(questionId: string, optIndex: number) {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== questionId || q.options.length <= 2) return q;
        return {
          ...q,
          options: q.options.filter((_, idx) => idx !== optIndex),
        };
      })
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setCreatedSlug(null);

    const payloadQuestions: QuestionInput[] = questions.map((q) => ({
      prompt: q.prompt,
      type: q.type,
      rubric: q.rubric,
      options: q.type === "multiple_choice" ? q.options : [],
    }));

    startTransition(async () => {
      const res = await createQuizAction({
        title,
        description,
        questions: payloadQuestions,
      });

      if (!res.ok) {
        setError(res.error);
        return;
      }

      nextSeqRef.current = 2;
      setTitle("");
      setDescription("");
      setQuestions([makeDraftQuestion(1)]);
      setSuccessMsg("Paket latihan berhasil disimpan! Bagikan link ini ke temanmu:");
      setCreatedSlug(res.quiz.slug);
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Buat Paket Latihan Baru
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Susun topik Teknik Informatika dan tuliskan rubrik/kunci agar Gemini
          AI bisa menilai serta memberi penjelasan ke temanmu.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
            Judul Kuis / Topik
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Dasar Struktur Data — Stack & Queue"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
            Deskripsi Singkat (Opsional)
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Tujuan latihan atau catatan pengantar untuk temanmu..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-4 border-t border-slate-100 pt-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            DAFTAR SOAL ({questions.length})
          </span>
          <button
            type="button"
            onClick={addQuestion}
            className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
          >
            + Tambah Soal
          </button>
        </div>

        {questions.map((q, index) => (
          <div
            key={q.id}
            className="space-y-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900">
                Soal #{index + 1}
              </span>
              <div className="flex items-center gap-2">
                <select
                  value={q.type}
                  onChange={(e) =>
                    updateQuestion(q.id, {
                      type: e.target.value as "multiple_choice" | "essay",
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="essay">Esai / Penjelasan</option>
                  <option value="multiple_choice">Pilihan Ganda</option>
                </select>

                {questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeQuestion(q.id)}
                    className="rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    Hapus
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Pertanyaan
              </label>
              <textarea
                rows={2}
                value={q.prompt}
                onChange={(e) => updateQuestion(q.id, { prompt: e.target.value })}
                placeholder="Tuliskan pertanyaan soal..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {q.type === "multiple_choice" && (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">
                    Opsi Pilihan Ganda
                  </span>
                  <button
                    type="button"
                    onClick={() => addOption(q.id)}
                    className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    + Tambah Opsi
                  </button>
                </div>

                {q.options.map((opt, optIdx) => (
                  <div key={optIdx} className="flex items-center gap-2">
                    <span className="w-5 text-center text-xs font-bold text-slate-500">
                      {String.fromCharCode(65 + optIdx)}.
                    </span>
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) =>
                        updateOption(q.id, optIdx, e.target.value)
                      }
                      placeholder={`Opsi ${String.fromCharCode(65 + optIdx)}`}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                    />
                    {q.options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeOption(q.id, optIdx)}
                        className="rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Rubrik / Kunci Jawaban
              </label>
              <textarea
                rows={2}
                value={q.rubric}
                onChange={(e) => updateQuestion(q.id, { rubric: e.target.value })}
                placeholder="Kriteria penilaian atau kunci jawaban yang diharapkan..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        ))}
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      {successMsg && (
        <div className="space-y-2 rounded-xl bg-emerald-50 p-3.5 text-xs font-medium text-emerald-700">
          <p>{successMsg}</p>
          {createdSlug && <CopyQuizLink slug={createdSlug} />}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
        >
          {isPending ? "Menyimpan..." : "Simpan Paket Kuis"}
        </button>
      </div>
    </form>
  );
}