import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ChevronRight, Lock, PenLine } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ArkaBriefing, Blocks, KeyPoints, Locked, PageHead, Quiz } from "@/components/shared";
import { apiGet, apiPost } from "@/lib/api";
import { errMsg, useMe } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import type { Essay, LessonOut, ModuleOut, QuizResult } from "@/lib/types";

const ESSAY_LABEL: Record<string, string> = { ai_graded: "Dinilai AI · menunggu tinjauan mentor", pending_review: "Menunggu penilaian mentor", reviewed: "Sudah ditinjau mentor" };

export function Course() {
  const { data: me } = useMe();
  const { data: mods } = useQuery({ queryKey: ["course"], queryFn: () => apiGet<ModuleOut[]>("/course") });
  const { data: essays } = useQuery({ queryKey: ["essays"], queryFn: () => apiGet<Essay[]>("/course/essays"), enabled: !!me?.is_member });
  const [essayFor, setEssayFor] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const qc = useQueryClient();
  const send = useMutation({
    mutationFn: (mid: string) => apiPost<Essay>(`/course/modules/${mid}/essay`, { answer }),
    onSuccess: (e) => { toast.success(e.ai_score != null ? `Esai dinilai AI: ${e.ai_score}/100` : "Esai terkirim ke mentor"); setEssayFor(null); setAnswer(""); qc.invalidateQueries({ queryKey: ["course"] }); qc.invalidateQueries({ queryKey: ["essays"] }); qc.invalidateQueries({ queryKey: ["me"] }); },
    onError: (e) => toast.error(errMsg(e)),
  });
  return (
    <div>
      <PageHead eyebrow="Edisi Member" title="The Plan Warrior Blueprint" desc="Enam bab, pelajaran pendek dengan poin kunci, briefing Arka, dan kuis kecil. Bab berikutnya terbuka setelah semua kuis bab sebelumnya lulus." />
      {!mods && <div className="h-64 animate-pulse rounded-2xl bg-panel" />}
      <div className="space-y-4">
        {mods?.map((m) => {
          const done = m.lessons.filter((l) => l.completed).length;
          const myEssay = essays?.find((e) => e.module_id === m.id);
          return (
            <div key={m.id} className={cn("rounded-3xl border bg-panel p-5 sm:p-6", m.unlocked ? "border-slate-800" : "border-slate-800/60")} data-testid={`module-card-${m.id}`}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-xs text-teal">BAB {m.order}</p>
                  <h2 className="text-xl font-bold text-white">{m.title} {!m.unlocked && <Lock className="ml-1 inline h-4 w-4 text-gold" />}</h2>
                  <p className="text-sm text-slate-400">{m.subtitle}</p>
                </div>
                <span className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-semibold", m.completed ? "bg-emerald-500/15 text-emerald-300" : "bg-elev text-slate-300")}>{done}/{m.lessons.length}</span>
              </div>
              <div className="mt-4 grid gap-2">
                {m.lessons.map((l) => l.locked ? (
                  <div key={l.id} className="flex items-center gap-3 rounded-xl border border-border/60 px-4 py-3 text-sm text-slate-500" data-testid={`lesson-row-${l.id}`}><Lock className="h-4 w-4 text-gold/70" /><span className="font-mono text-xs">{l.code}</span>{l.title}</div>
                ) : (
                  <Link key={l.id} to={`/member/modul/${l.id}`} className="flex items-center gap-3 rounded-xl border border-border px-4 py-3 text-sm text-slate-200 transition-colors hover:border-teal/50" data-testid={`lesson-row-${l.id}`}>
                    {l.completed ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <span className="h-4 w-4 rounded-full border border-teal/60" />}
                    <span className="font-mono text-xs text-teal">{l.code}</span><span className="flex-1">{l.title}</span>
                    {l.free_preview && !me?.is_member && <span className="rounded-full bg-teal/15 px-2 py-0.5 text-[10px] text-teal">Cicipan gratis</span>}
                    <ChevronRight className="h-4 w-4 text-slate-500" />
                  </Link>
                ))}
              </div>
              {me?.is_member && m.completed && (
                <div className="mt-4 rounded-xl border border-gold/30 bg-gold/5 p-4" data-testid={`module-essay-${m.id}`}>
                  <p className="flex items-center gap-2 text-sm font-semibold text-gold"><PenLine className="h-4 w-4" />Tugas esai bab (dinilai AI, ditinjau mentor)</p>
                  <p className="mt-1 text-sm text-slate-300">{m.essay_question}</p>
                  {myEssay ? (
                    <p className="mt-2 text-xs text-slate-400">{ESSAY_LABEL[myEssay.status]} · Skor {myEssay.final_score ?? myEssay.ai_score ?? "-"}{myEssay.mentor_feedback ? ` · Mentor: ${myEssay.mentor_feedback}` : myEssay.ai_feedback ? ` · AI: ${myEssay.ai_feedback}` : ""}</p>
                  ) : essayFor === m.id ? (
                    <div className="mt-3 space-y-2">
                      <Textarea rows={5} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Tulis jawabanmu (min. 30 karakter)…" data-testid="essay-answer-input" />
                      <Button onClick={() => send.mutate(m.id)} disabled={send.isPending || answer.length < 30} data-testid="essay-submit-button">{send.isPending ? "Mengirim & menilai…" : "Kirim esai"}</Button>
                    </div>
                  ) : <Button variant="outline" size="sm" className="mt-3" onClick={() => setEssayFor(m.id)} data-testid={`essay-open-${m.id}`}>Kerjakan esai</Button>}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {me && !me.is_member && <div className="mt-6"><Locked title="Buka 6 bab lengkap" desc="Akun gratis dapat mencicipi pelajaran 1.1 dan 1.2. Upgrade untuk membuka semua bab, kuis, dan esai yang dinilai AI." testid="course-locked" /></div>}
    </div>
  );
}

export function Lesson() {
  const { id = "" } = useParams();
  const qc = useQueryClient();
  const { data: le, error } = useQuery({ queryKey: ["lesson", id], queryFn: () => apiGet<LessonOut>(`/course/lessons/${id}`), retry: false });
  const [result, setResult] = useState<QuizResult | null>(null);
  const submit = useMutation({
    mutationFn: (answers: number[]) => apiPost<QuizResult>(`/course/lessons/${id}/quiz`, { answers }),
    onSuccess: (r) => { setResult(r); if (r.passed) { qc.invalidateQueries({ queryKey: ["course"] }); qc.invalidateQueries({ queryKey: ["me"] }); qc.invalidateQueries({ queryKey: ["lesson", id] }); } },
  });
  if (error) return <Locked title="Pelajaran terkunci" desc={errMsg(error)} testid="lesson-locked" />;
  if (!le) return <div className="h-96 animate-pulse rounded-2xl bg-panel" />;
  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/member/modul" className="text-sm text-teal" data-testid="lesson-back-link">← Semua modul</Link>
      <PageHead eyebrow={`Pelajaran ${le.code}`} title={le.title} />
      <div className="space-y-6">
        <ArkaBriefing text={le.briefing} />
        <article className="rounded-3xl border border-slate-800 bg-panel p-5 sm:p-8" data-testid="lesson-content"><Blocks blocks={le.blocks} /></article>
        <KeyPoints points={le.key_points} />
        <div className="rounded-3xl border border-teal/30 bg-panel p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-bold text-white">Kuis kecil {le.completed && <span className="ml-2 text-sm text-emerald-400">✓ sudah lulus</span>}</h2>
          <Quiz key={id} questions={le.quiz} onSubmit={(a) => submit.mutate(a)} result={result} pending={submit.isPending} testid="lesson-quiz" />
        </div>
        {(result?.passed || le.completed) && le.next_lesson_id && (
          <Link to={`/member/modul/${le.next_lesson_id}`} onClick={() => setResult(null)} className={cn(buttonVariants(), "h-12 w-full rounded-xl font-bold")} data-testid="lesson-next-button">Pelajaran berikutnya →</Link>
        )}
      </div>
    </div>
  );
}
