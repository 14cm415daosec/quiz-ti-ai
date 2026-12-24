"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createQuizAction, type QuestionInput } from "@/app/actions";
import { CopyQuizLink } from "@/components/CopyQuizLink";

type FormQuestionType =
  | "short_answer"
  | "paragraph"
  | "multiple_choice"
  | "checkbox"
  | "dropdown"
  | "linear_scale"
  | "rating"
  | "date"
  | "time";

interface DraftQuestion {
  id: string;
  type: FormQuestionType;
  prompt: string;
  rubric: string;
  options: string[];
  required: boolean;
  scaleMin: number;
  scaleMax: number;
  scaleMinLabel: string;
  scaleMaxLabel: string;
}

const QUESTION_TYPE_LABELS: Record<FormQuestionType, string> = {
  short_answer: "Jawaban singkat",
  paragraph: "Paragraf / Esai",
  multiple_choice: "Pilihan ganda",
  checkbox: "Kotak centang",
  dropdown: "Drop-down",
  linear_scale: "Skala linier",
  rating: "Rating",
  date: "Tanggal",
  time: "Waktu",
};

const HAS_OPTIONS: FormQuestionType[] = [
  "multiple_choice",
  "checkbox",
  "dropdown",
];

export function QuizBuilder() {
  const router = useRouter();
  const nextSeqRef = useRef(2);

  function makeDraftQuestion(seq: number): DraftQuestion {
    return {
      id: `draft-${seq}`,
      type: "multiple_choice",
      prompt: "",
      rubric: "",
      options: ["", ""],
      required: true,
      scaleMin: 1,
      scaleMax: 5,
      scaleMinLabel: "Kurang",
      scaleMaxLabel: "Sangat Baik",
    };
  }

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState<DraftQuestion[]>(() => [
    makeDraftQuestion(1),
  ]);
  const [activeId, setActiveId] = useState<string>("draft-1");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [createdSlug, setCreatedSlug] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function addQuestionAt(afterIndex?: number) {
    setError(null);
    const seq = nextSeqRef.current++;
    const newQ = makeDraftQuestion(seq);

    setQuestions((prev) => {
      if (afterIndex === undefined || afterIndex < 0 || afterIndex >= prev.length) {
        return [...prev, newQ];
      }
      const next = [...prev];
      next.splice(afterIndex + 1, 0, newQ);
      return next;
    });
    setActiveId(newQ.id);

    // Otomatis gulir halus ke soal baru
    setTimeout(() => {
      const el = document.getElementById(`question-card-${newQ.id}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
  }

  function duplicateQuestion(index: number) {
    setError(null);
    const seq = nextSeqRef.current++;
    const source = questions[index];
    const copy: DraftQuestion = {
      ...source,
      id: `draft-${seq}`,
      options: [...source.options],
    };

    setQuestions((prev) => {
      const next = [...prev];
      next.splice(index + 1, 0, copy);
      return next;
    });
    setActiveId(copy.id);
  }

  function moveQuestion(index: number, direction: "up" | "down") {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= questions.length) return;

    setQuestions((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[targetIndex];
      next[targetIndex] = temp;
      return next;
    });
  }

  function removeQuestion(id: string) {
    setError(null);
    setQuestions((prev) => {
      if (prev.length <= 1) return prev;
      const filtered = prev.filter((q) => q.id !== id);
      if (activeId === id) {
        setActiveId(filtered[0].id);
      }
      return filtered;
    });
  }

  function updateQuestion(id: string, patch: Partial<DraftQuestion>) {
    setError(null);
    setSuccessMsg(null);
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        const next = { ...q, ...patch };
        if (
          patch.type &&
          HAS_OPTIONS.includes(patch.type) &&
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

    // Petakan tipe soal ala Google Forms ke format backend & AI grader yang sudah ada
    const payloadQuestions: QuestionInput[] = questions.map((q) => {
      const isMulti = HAS_OPTIONS.includes(q.type);
      let rubricText = q.rubric.trim();

      if (q.type === "linear_scale") {
        rubricText = `[Skala Linier ${q.scaleMin}–${q.scaleMax}: ${q.scaleMinLabel || "-"} s.d. ${q.scaleMaxLabel || "-"}] ${rubricText}`.trim();
      } else if (q.type === "rating") {
        rubricText = `[Rating 1–5 bintang] ${rubricText}`.trim();
      } else if (q.type === "checkbox") {
        rubricText = `[Kotak Centang / Bisa pilih lebih dari satu] ${rubricText}`.trim();
      } else if (q.type === "dropdown") {
        rubricText = `[Drop-down] ${rubricText}`.trim();
      } else if (q.type === "date") {
        rubricText = `[Format Tanggal] ${rubricText}`.trim();
      } else if (q.type === "time") {
        rubricText = `[Format Waktu] ${rubricText}`.trim();
      } else if (q.type === "short_answer") {
        rubricText = `[Jawaban Singkat] ${rubricText}`.trim();
      }

      return {
        prompt: q.prompt,
        type: isMulti ? "multiple_choice" : "essay",
        rubric: rubricText,
        options: isMulti ? q.options : [],
      };
    });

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
      const firstQ = makeDraftQuestion(1);
      setTitle("");
      setDescription("");
      setQuestions([firstQ]);
      setActiveId(firstQ.id);
      setSuccessMsg("Paket latihan berhasil disimpan! Bagikan link ini ke temanmu:");
      setCreatedSlug(res.quiz.slug);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="relative space-y-6 pb-20">
      {/* Header Judul Kuis ala Google Formulir */}
      <div className="rounded-2xl border-t-4 border-t-indigo-600 border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Buat Paket Latihan Baru
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Susun soal ala Google Formulir dan tuliskan rubrik/kunci agar Gemini
              AI bisa menilai otomatis.
            </p>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            Total {questions.length} Soal
          </span>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Judul Kuis / Topik
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Dasar Struktur Data — Stack & Queue"
              className="w-full border-b-2 border-slate-200 bg-transparent px-1 py-2 text-lg font-semibold text-slate-900 focus:border-indigo-600 focus:outline-none"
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
              placeholder="Tujuan latihan atau catatan pengantar untuk peserta..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Daftar Kartu Soal */}
      <div className="space-y-4">
        {questions.map((q, index) => {
          const isActive = activeId === q.id;
          const usesOptions = HAS_OPTIONS.includes(q.type);

          return (
            <div
              id={`question-card-${q.id}`}
              key={q.id}
              onClick={() => setActiveId(q.id)}
              className={`rounded-2xl border bg-white p-5 shadow-sm transition-all ${
                isActive
                  ? "border-l-4 border-l-indigo-600 border-indigo-200 ring-2 ring-indigo-500/10"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              {/* Baris Atas: Nomor Soal + Pilihan Tipe Soal */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                    {index + 1}
                  </span>
                  Soal #{index + 1}
                </span>

                <select
                  value={q.type}
                  onChange={(e) =>
                    updateQuestion(q.id, {
                      type: e.target.value as FormQuestionType,
                    })
                  }
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
                >
                  {(Object.keys(QUESTION_TYPE_LABELS) as FormQuestionType[]).map(
                    (typeKey) => (
                      <option key={typeKey} value={typeKey}>
                        {QUESTION_TYPE_LABELS[typeKey]}
                      </option>
                    )
                  )}
                </select>
              </div>

              {/* Input Pertanyaan */}
              <div className="mt-4">
                <textarea
                  rows={2}
                  value={q.prompt}
                  onChange={(e) =>
                    updateQuestion(q.id, { prompt: e.target.value })
                  }
                  placeholder="Pertanyaan tanpa judul..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              {/* Area Opsi sesuai Tipe Soal */}
              {usesOptions && (
                <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">
                      {q.type === "multiple_choice" && "Opsi Pilihan Ganda"}
                      {q.type === "checkbox" && "Opsi Kotak Centang"}
                      {q.type === "dropdown" && "Daftar Opsi Drop-down"}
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
                    <div key={optIdx} className="flex items-center gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center text-xs font-bold text-slate-500">
                        {q.type === "multiple_choice" && (
                          <span className="h-4 w-4 rounded-full border-2 border-slate-300" />
                        )}
                        {q.type === "checkbox" && (
                          <span className="h-4 w-4 rounded border-2 border-slate-300" />
                        )}
                        {q.type === "dropdown" && `${optIdx + 1}.`}
                      </span>
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) =>
                          updateOption(q.id, optIdx, e.target.value)
                        }
                        placeholder={`Opsi ${String.fromCharCode(65 + optIdx)}`}
                        className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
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

              {/* Preview tipe Skala Linier */}
              {q.type === "linear_scale" && (
                <div className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 sm:grid-cols-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600">
                      Rentang:
                    </span>
                    <select
                      value={q.scaleMin}
                      onChange={(e) =>
                        updateQuestion(q.id, {
                          scaleMin: Number(e.target.value),
                        })
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
                    >
                      <option value={0}>0</option>
                      <option value={1}>1</option>
                    </select>
                    <span className="text-xs text-slate-500">s.d.</span>
                    <select
                      value={q.scaleMax}
                      onChange={(e) =>
                        updateQuestion(q.id, {
                          scaleMax: Number(e.target.value),
                        })
                      }
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
                    >
                      {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                        <option key={num} value={num}>
                          {num}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={q.scaleMinLabel}
                      onChange={(e) =>
                        updateQuestion(q.id, { scaleMinLabel: e.target.value })
                      }
                      placeholder="Label min (mis. Kurang)"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800"
                    />
                    <input
                      type="text"
                      value={q.scaleMaxLabel}
                      onChange={(e) =>
                        updateQuestion(q.id, { scaleMaxLabel: e.target.value })
                      }
                      placeholder="Label max (mis. Sangat Baik)"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800"
                    />
                  </div>
                </div>
              )}

              {/* Preview tipe Rating */}
              {q.type === "rating" && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-lg text-amber-400">
                  <span>★</span>
                  <span>★</span>
                  <span>★</span>
                  <span>★</span>
                  <span>★</span>
                  <span className="ml-2 text-xs text-slate-500">
                    Peserta memberikan rating 1 sampai 5 bintang
                  </span>
                </div>
              )}

              {/* Preview tipe Tanggal / Waktu / Jawaban Singkat */}
              {(q.type === "date" ||
                q.type === "time" ||
                q.type === "short_answer") && (
                <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-3.5 py-2.5 text-xs text-slate-500">
                  {q.type === "date" && "Input kalender (Hari, Bulan, Tahun)"}
                  {q.type === "time" && "Input jam & menit (JJ:MM)"}
                  {q.type === "short_answer" && "Teks jawaban singkat"}
                </div>
              )}

              {/* Rubrik / Kunci Jawaban untuk AI */}
              <div className="mt-4">
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Rubrik / Kunci Jawaban (untuk Penilaian AI)
                </label>
                <textarea
                  rows={2}
                  value={q.rubric}
                  onChange={(e) =>
                    updateQuestion(q.id, { rubric: e.target.value })
                  }
                  placeholder="Contoh: Kunci B — atau kriteria penilaian yang diharapkan AI..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {/* Toolbar Bawah di Setiap Kartu Soal (Tidak Perlu Gulir ke Atas) */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      addQuestionAt(index);
                    }}
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                  >
                    + Tambah Soal di Bawah
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      duplicateQuestion(index);
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Duplikat
                  </button>
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      moveQuestion(index, "up");
                    }}
                    title="Pindah ke atas"
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={index === questions.length - 1}
                    onClick={(e) => {
                      e.stopPropagation();
                      moveQuestion(index, "down");
                    }}
                    title="Pindah ke bawah"
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    ↓
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <label
                    onClick={(e) => e.stopPropagation()}
                    className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600"
                  >
                    <input
                      type="checkbox"
                      checked={q.required}
                      onChange={(e) =>
                        updateQuestion(q.id, { required: e.target.checked })
                      }
                      className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    Wajib diisi
                  </label>

                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeQuestion(q.id);
                      }}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pesan Error & Sukses */}
      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      {successMsg && (
        <div className="space-y-2 rounded-xl bg-emerald-50 p-4 text-xs font-medium text-emerald-700">
          <p>{successMsg}</p>
          {createdSlug && <CopyQuizLink slug={createdSlug} />}
        </div>
      )}

      {/* Action Bar Bawah */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <button
          type="button"
          onClick={() => addQuestionAt()}
          className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
        >
          + Tambah Soal Baru
        </button>

        <button
          type="submit"
          disabled={isPending}
          className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
        >
          {isPending ? "Menyimpan..." : "Simpan Paket Kuis"}
        </button>
      </div>

      {/* Floating Toolbar Kanan (Hanya tampil di layar lebar, ala Google Forms) */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
        <button
          type="button"
          onClick={() => addQuestionAt()}
          title="Tambah soal baru di paling bawah"
          className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-2xl font-light text-white transition hover:bg-indigo-700"
        >
          +
        </button>
        <button
          type="submit"
          disabled={isPending}
          title="Simpan paket kuis"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
        >
          OK
        </button>
      </div>
    </form>
  );
}