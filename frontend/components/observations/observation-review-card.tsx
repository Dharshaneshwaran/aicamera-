"use client";

import { useState } from "react";
import { Camera, CheckCircle2, Clock3, ExternalLink, FileQuestion, ShieldAlert, UserRoundCheck, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import type { AIObservation, ObservationStatus } from "@/types/observation";

const tone = (severity: AIObservation["severity"]) => severity === "urgent" ? "danger" : severity === "attention" ? "warning" : "info";
const labels: Record<ObservationStatus, string> = { pending_review: "Pending human review", verified_observation: "Verified observation", dismissed: "Dismissed", needs_context: "Needs context", escalated_for_support: "Escalated for support" };

export function ObservationReviewCard({ observation, onReview, reviewing }: { observation: AIObservation; onReview: (status: ObservationStatus, note: string) => Promise<void>; reviewing: boolean }) {
  const [status, setStatus] = useState<ObservationStatus>("needs_context");
  const [note, setNote] = useState("");
  const pending = observation.status === "pending_review";
  return <Card className="overflow-hidden"><CardHeader><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Badge tone={tone(observation.severity)}>{observation.severity}</Badge><Badge tone="default">{observation.module.replaceAll("_", " ")}</Badge><span className="font-mono text-xs text-muted-foreground">OBS-{String(observation.id).padStart(5, "0")}</span></div><CardTitle className="mt-3">{observation.summary}</CardTitle></div><Badge tone={pending ? "warning" : observation.status === "dismissed" ? "default" : "success"}>{labels[observation.status]}</Badge></CardHeader><CardContent className="space-y-5">
    <div className="grid gap-3 md:grid-cols-4"><Meta icon={Camera} label="Camera" value={observation.camera_name ?? `Camera ${observation.camera_id}`} /><Meta icon={Clock3} label="Observed" value={new Date(observation.observed_at).toLocaleString()} /><Meta icon={ShieldAlert} label="Confidence" value={`${Math.round(observation.confidence * 100)}%`} /><Meta icon={UserRoundCheck} label="Student" value={observation.student_name ?? "Not associated"} /></div>
    <div className="rounded-2xl border border-border bg-muted/20 p-4"><p className="text-xs font-semibold uppercase tracking-[.14em] text-muted-foreground">Why the AI created this observation</p><p className="mt-2 text-sm leading-6">{observation.reason}</p></div>
    {observation.evidence_url ? <a href={observation.evidence_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-teal-400 hover:underline"><ExternalLink className="h-4 w-4" />Open saved evidence</a> : <div className="flex items-center gap-2 text-sm text-muted-foreground"><FileQuestion className="h-4 w-4" />No evidence file attached; request context before verification.</div>}
    {pending ? <div className="space-y-3 rounded-2xl border border-teal-400/20 bg-teal-500/5 p-4"><p className="text-sm font-semibold">Human verification decision</p><Select value={status} onChange={event => setStatus(event.target.value as ObservationStatus)}><option value="needs_context">Request more context</option><option value="verified_observation">Verify as an observation</option><option value="dismissed">Dismiss false or irrelevant result</option><option value="escalated_for_support">Escalate for staff support</option></Select><textarea value={note} onChange={event => setNote(event.target.value)} placeholder="Record what you checked, what the evidence shows, and why you chose this action..." className="min-h-24 w-full rounded-xl border border-border bg-background p-3 text-sm outline-none focus:border-teal-400" /><Button disabled={reviewing || note.trim().length < 3} onClick={() => void onReview(status, note.trim())}>{status === "dismissed" ? <XCircle className="mr-2 h-4 w-4" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}{reviewing ? "Saving review..." : "Save human decision"}</Button></div> : <div className="rounded-2xl border border-border bg-muted/20 p-4"><p className="text-sm font-medium">Reviewed by {observation.reviewer_name ?? "school staff"}</p><p className="mt-1 text-sm text-muted-foreground">{observation.review_note}</p></div>}
  </CardContent></Card>;
}

function Meta({ icon: Icon, label, value }: { icon: typeof Camera; label: string; value: string }) { return <div className="rounded-xl border border-border bg-muted/15 p-3"><Icon className="h-4 w-4 text-teal-400" /><p className="mt-2 text-[10px] uppercase tracking-[.14em] text-muted-foreground">{label}</p><p className="mt-1 text-sm font-medium">{value}</p></div>; }

