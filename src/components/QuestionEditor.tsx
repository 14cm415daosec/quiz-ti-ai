"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateQuestionAction } from "@/app/actions";

interface QuestionItem {
  id: string;
  prompt: string;
  type: string;
  rubric: string;
  options: string[];
}

interface QuestionEditorProps {
  quizId: string;
  quizSlug: string;
  questions: QuestionItem[];
}

function normalizeType(type: string): "multiple_choice" | "essay" {
  return type === "multiple_choice" || type === "MULTIPLE_CHOICE"
    ? "multiple_choice"
    : "essay";
}

export function QuestionEditor({
  quizId,
  quizSlug,
  questions,
}: QuestionEditorProps) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<Record<string, QuestionItem>>(() =>
    Object.fromEntries(
      questions.map((q) => [
        q.id,
        {
          ...q,
          type: normalizeType(q.type),
          options: q.options && q.options.length > 0 ? [...q.options] : ["", ""],
        },
      ])
    )
  );
  const [savingId, setSavingId] = useState<string | null>(null);
  const [statusMap, setStatusMap] = useState<
    Record<string, { type: "success" | "error"; message: string }>
  >({});
  const [isPending, startTransition] = useTransition();

  function updateField(
    questionId: string,
    field: "prompt" | "type" | "rubric",
    value: string
  ) {
    setDrafts((prev) => {
      const current = prev[questionId];
      const nextType = field === "type" ? normalizeType(value) : current.type;
      const nextOptions =
        nextType === "multiple_choice" && current.options.length < 2
          ? ["", ""]
          : current.options;

      return {
        ...prev,
        [questionId]: {
          ...current,
          [field]: field === "type" ? nextType : value,
          options: nextOptions,
        },
      };
    });
    setStatusMap((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  }

  function updateOption(questionId: string, optionIndex: number, value: string) {
    setDrafts((prev) => {
      const current = prev[questionId];
      const nextOptions = [...current.options];
      nextOptions[optionIndex] = value;
      return {
        ...prev,
        [questionId]: {
          ...current,
          options: nextOptions,
        },
      };
    });
  }

  function addOption(questionId: string) {
    setDrafts((prev) => {
      const current = prev[questionId];
      return {
        ...prev,
        [questionId]: {
          ...current,
          options: [...current.options, ""],
        },
      };
    });
  }

  function removeOption(questionId: string, optionIndex: number) {
    setDrafts((prev) => {
      const current = prev[questionId];
      if (current.options.length <= 2) return prev;
      return {
        ...prev,
        [questionId]: {
          ...current,
          options: current.options.filter((_, idx) => idx !== optionIndex),
        },
      };
    });
  }

  function handleSave(questionId: string) {
    const item = drafts[questionId];
    if (!item) return;

    const currentType = normalizeType(item.type);

    setSavingId(questionId);
    startTransition(async () => {
      const res = await updateQuestionAction({
        questionId: item.id,
        quizId,
        quizSlug,
        prompt: item.prompt,
        type: currentType,
        rubric: item.rubric,
        options: currentType === "multiple_choice" ? item.options : [],
      });

      setSavingId(null);

      if (!res.ok) {
        setStatusMap((prev) => ({
          ...prev,
          [questionId]: { type: "error", message: res.error },
        }));
        return;
      }

      setStatusMap((prev) => ({
        ...prev,
        [questionId]: {
          type: "success",
          message: "Soal, opsi, dan rubrik berhasil diperbarui.",
        },
      }));
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      {questions.map((q, index) => {
        const draft = drafts[q.id] ?? q;
        const currentType = normalizeType(draft.type);
        const status = statusMap[q.id];
        const isSavingThis = isPending && savingId === q.id;

        return (
          <div
            key={q.id}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900">
                Soal #{index + 1}
              </h2>
              <select
                value={currentType}
                onChange={(e) => updateField(q.id, "type", e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
              >
                <option value="essay">Esai / Penjelasan</option>
                <option value="multiple_choice">Pilihan Ganda</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Pertanyaan Soal
              </label>
              <textarea
                rows={3}
                value={draft.prompt}
                onChange={(e) => updateField(q.id, "prompt", e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {currentType === "multiple_choice" && (
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Opsi Pilihan Ganda
                  </label>
                  <button
                    type="button"
                    onClick={() => addOption(q.id)}
                    className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-indigo-600 shadow-sm ring-1 ring-slate-200 hover:bg-indigo-50"
                  >
                    + Tambah Opsi
                  </button>
                </div>

                <div className="space-y-2">
                  {draft.options.map((opt, optIdx) => (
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
                        className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                      />
                      {draft.options.length > 2 && (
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
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Rubrik / Kunci Penilaian
              </label>
              <textarea
                rows={3}
                value={draft.rubric}
                onChange={(e) => updateField(q.id, "rubric", e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {status && (
              <p
                className={`rounded-lg px-3 py-2 text-xs font-medium ${
                  status.type === "success"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-red-50 text-red-600"
                }`}
              >
                {status.message}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => handleSave(q.id)}
                disabled={isSavingThis}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
              >
                {isSavingThis ? "Menyimpan..." : "Simpan Perubahan Soal"}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}