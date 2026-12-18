"use client";

import { useEffect, useRef, useState, useTransition } from "react";

interface QuestionData {
  id: string;
  prompt: string;
  type: string;
  options: string[];
}

interface QuestionEvaluation {
  score: number;
  feedback: string;
}

interface QuizRunnerProps {
  quizId: string;
  quizSlug: string;
  isGuest?: boolean;
  questions: QuestionData[];
}

export function QuizRunner({
  quizId,
  quizSlug,
  isGuest = false,
  questions,
}: QuizRunnerProps) {
  const storageKey = `quiz-draft:${quizSlug}:${isGuest ? "guest" : "mentor"}`;
  const reviewTopRef = useRef<HTMLDivElement | null>(null);

  const [participantName, setParticipantName] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [hydrated, setHydrated] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [evaluations, setEvaluations] = useState<
    Record<string, QuestionEvaluation>
  >({});
  const [averageScore, setAverageScore] = useState<number | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let active = true;

    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const raw = window.sessionStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            participantName?: string;
            answers?: Record<string, string>;
            evaluations?: Record<string, QuestionEvaluation>;
            averageScore?: number | null;
            isSubmitted?: boolean;
          };
          if (typeof parsed.participantName === "string") {
            setParticipantName(parsed.participantName);
          }
          if (parsed.answers && typeof parsed.answers === "object") {
            setAnswers(parsed.answers);
          }
          if (parsed.evaluations && typeof parsed.evaluations === "object") {
            setEvaluations(parsed.evaluations);
          }
          if (typeof parsed.averageScore === "number") {
            setAverageScore(parsed.averageScore);
          }
          if (Boolean(parsed.isSubmitted)) {
            setIsSubmitted(true);
          }
        }
      } catch {
        // Abaikan jika sessionStorage tidak tersedia
      } finally {
        if (active) {
          setHydrated(true);
        }
      }
    });

    return () => {
      active = false;
    };
  }, [storageKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.sessionStorage.setItem(
        storageKey,
        JSON.stringify({
          participantName,
          answers,
          evaluations,
          averageScore,
          isSubmitted,
        })
      );
    } catch {
      // Abaikan error kuota/storage
    }
  }, [
    hydrated,
    storageKey,
    participantName,
    answers,
    evaluations,
    averageScore,
    isSubmitted,
  ]);

  useEffect(() => {
    if (isGuest && isSubmitted) {
      reviewTopRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [isGuest, isSubmitted]);

  function setAnswer(questionId: string, value: string) {
    setErrorMsg(null);
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const unansweredIndex = questions.findIndex(
      (q) => !(answers[q.id] ?? "").trim()
    );
    if (unansweredIndex !== -1) {
      setErrorMsg(`Soal #${unansweredIndex + 1} belum dijawab.`);
      return;
    }

    startTransition(async () => {
      try {
        const cleanName = participantName.trim() || "Peserta";
        const res = await fetch(`/api/quiz/${quizSlug}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            quizId,
            participantName: cleanName,
            answers,
          }),
        });

        const data = await res.json().catch(() => null);

        if (!res.ok || !data?.ok) {
          setErrorMsg(
            data?.error || "Gagal menilai jawaban. Silakan coba lagi."
          );
          return;
        }

        const nextEvals = data.resultsByQuestion ?? {};
        const nextAvg =
          typeof data.averageScore === "number" ? data.averageScore : null;

        setEvaluations(nextEvals);
        setAverageScore(nextAvg);
        setIsSubmitted(true);
      } catch {
        setErrorMsg("Gagal mengirim jawaban. Periksa koneksi server.");
      }
    });
  }

  const showReviewMode = isGuest && isSubmitted;

  return (
    <div ref={reviewTopRef} className="scroll-mt-6 space-y-4">
      {showReviewMode ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                  Review Hasil Soal
                </span>
                <h2 className="mt-2 text-lg font-bold text-slate-900">
                  {participantName.trim() || "Peserta"}
                </h2>
              </div>

              {averageScore !== null && (
                <div className="rounded-2xl bg-indigo-50 px-4 py-2.5 text-right">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600">
                    Total Skor
                  </p>
                  <p className="text-xl font-extrabold text-indigo-900">
                    {averageScore} / 100
                  </p>
                </div>
              )}
            </div>
          </div>

          {questions.map((q, index) => {
            const evalItem = evaluations[q.id];
            const userAns = (answers[q.id] ?? "").trim() || "(Kosong)";

            return (
              <div
                key={q.id}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-bold text-slate-900">
                    Soal #{index + 1}: {q.prompt}
                  </p>
                  {evalItem && (
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        evalItem.score >= 70
                          ? "bg-emerald-100 text-emerald-800"
                          : evalItem.score >= 40
                          ? "bg-amber-100 text-amber-800"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      Skor: {evalItem.score}/100
                    </span>
                  )}
                </div>

                <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                  <span className="font-semibold text-slate-900">
                    Jawabanmu:{" "}
                  </span>
                  {userAns}
                </div>

                {evalItem && (
                  <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 px-3.5 py-2.5 text-xs text-slate-700">
                    <span className="font-semibold text-indigo-950">
                      Feedback AI:{" "}
                    </span>
                    {evalItem.feedback}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Nama Peserta
            </label>
            <input
              type="text"
              value={participantName}
              onChange={(e) => setParticipantName(e.target.value)}
              placeholder="Masukkan nama panggilanmu..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {questions.map((q, index) => {
            const isMcq =
              q.type === "multiple_choice" || q.type === "MULTIPLE_CHOICE";
            const currentVal = answers[q.id] ?? "";
            const evalItem = evaluations[q.id];

            return (
              <div
                key={q.id}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-bold text-slate-900">
                    Soal #{index + 1}: {q.prompt}
                  </p>
                  {evalItem && (
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        evalItem.score >= 70
                          ? "bg-emerald-100 text-emerald-800"
                          : evalItem.score >= 40
                          ? "bg-amber-100 text-amber-800"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      Skor: {evalItem.score}/100
                    </span>
                  )}
                </div>

                {isMcq && q.options.length > 0 ? (
                  <div className="space-y-2">
                    {q.options.map((opt, idx) => {
                      const letter = String.fromCharCode(65 + idx);
                      const optionValue = `${letter}. ${opt}`;
                      const checked = currentVal === optionValue;

                      return (
                        <label
                          key={idx}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2 text-sm transition-colors ${
                            checked
                              ? "border-indigo-500 bg-indigo-50/70 text-slate-900"
                              : "border-slate-200 text-slate-800 hover:bg-slate-50"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`question-${q.id}`}
                            checked={checked}
                            onChange={() => setAnswer(q.id, optionValue)}
                            className="h-4 w-4 text-indigo-600"
                          />
                          <span>
                            <strong>{letter}.</strong> {opt}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <textarea
                    rows={4}
                    value={currentVal}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                    placeholder="Tuliskan jawaban atau penjelasanmu di sini..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                )}

                {evalItem && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                    <span className="font-semibold text-slate-900">
                      Feedback AI:{" "}
                    </span>
                    {evalItem.feedback}
                  </div>
                )}
              </div>
            );
          })}

          {errorMsg && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-600">
              {errorMsg}
            </p>
          )}

          {averageScore !== null && (
            <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-bold text-emerald-900">
              <span>Total Skor Akhir</span>
              <span>{averageScore} / 100</span>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:opacity-50"
            >
              {isPending ? "Mengirim & Menilai..." : "Kirim Jawaban"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}