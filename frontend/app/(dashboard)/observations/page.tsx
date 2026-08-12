"use client";

import { useCallback, useEffect, useState } from "react";
import { ClipboardCheck, GraduationCap, LoaderCircle, ShieldCheck, UsersRound } from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { ObservationReviewCard } from "@/components/observations/observation-review-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { fetchObservations, reviewObservation } from "@/services/observations";
import type { AIObservation, ObservationModule, ObservationStatus } from "@/types/observation";

export default function ObservationsPage() {
  const [items, setItems] = useState<AIObservation[]>([]), [pending, setPending] = useState(0), [loading, setLoading] = useState(true), [error, setError] = useState(""), [reviewing, setReviewing] = useState<number | null>(null);
  const [status, setStatus] = useState<ObservationStatus | "all">("pending_review"), [module, setModule] = useState<ObservationModule | "all">("all");
  const load = useCallback(async () => { setLoading(true); setError(""); try { const data = await fetchObservations({ status: status === "all" ? undefined : status, module: module === "all" ? undefined : module }); setItems(data.items); setPending(data.pending_count); } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load observations"); } finally { setLoading(false); } }, [module, status]);
  useEffect(() => { const initial = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(initial); }, [load]);
  const review = async (item: AIObservation, decision: ObservationStatus, note: string) => { setReviewing(item.id); try { await reviewObservation(item.id, decision, note); await load(); } finally { setReviewing(null); } };
  return <PageShell eyebrow="Human Verification Workflow" title="AI Observation Review" description="Review AI observations with evidence and context before any school action is taken." actions={<><Badge tone="warning">{pending} awaiting review</Badge><Badge tone="info"><ShieldCheck className="mr-1 h-3 w-3" />Human decision required</Badge></>}>
    <div className="grid gap-4 md:grid-cols-3"><Purpose icon={ShieldCheck} title="Why this exists" text="Prevent automated accusations by placing trained staff between AI output and school action." /><Purpose icon={UsersRound} title="Who uses it" text="Security verifies immediate events; teachers add context; counselors and principals review support needs." /><Purpose icon={GraduationCap} title="What staff should do" text="Check evidence, confirm context, document a reason, and escalate only when appropriate." /></div>
    <Card className="flex flex-col gap-3 p-4 md:flex-row md:items-center"><Select value={status} onChange={event => setStatus(event.target.value as ObservationStatus | "all")}><option value="pending_review">Awaiting review</option><option value="all">All statuses</option><option value="verified_observation">Verified observations</option><option value="dismissed">Dismissed</option><option value="needs_context">Needs context</option><option value="escalated_for_support">Escalated for support</option></Select><Select value={module} onChange={event => setModule(event.target.value as ObservationModule | "all")}><option value="all">All AI modules</option><option value="face_detection">Face Detection</option><option value="behavior_detection">Behavior Detection</option><option value="eye_analysis">Eye Analysis</option><option value="thermal_monitoring">Thermal Monitoring</option><option value="environmental_sensor">Environmental Sensor</option></Select><Button variant="secondary" onClick={() => void load()}>Refresh queue</Button></Card>
    {loading ? <div className="grid min-h-64 place-items-center"><div className="text-center"><LoaderCircle className="mx-auto h-8 w-8 animate-spin text-teal-400" /><p className="mt-3 text-sm text-muted-foreground">Loading review queue...</p></div></div> : error ? <Card className="p-6 text-center"><p className="text-rose-400">{error}</p><Button className="mt-4" onClick={() => void load()}>Try again</Button></Card> : items.length ? <div className="space-y-5">{items.map(item => <ObservationReviewCard key={item.id} observation={item} reviewing={reviewing === item.id} onReview={(decision, note) => review(item, decision, note)} />)}</div> : <Card className="grid min-h-64 place-items-center p-8 text-center"><div><ClipboardCheck className="mx-auto h-10 w-10 text-emerald-400" /><h3 className="mt-4 text-lg font-semibold">No observations in this queue</h3><p className="mt-2 max-w-md text-sm text-muted-foreground">AI results appear here only after a module creates an auditable observation with a camera, confidence, reason, timestamp, and evidence reference.</p></div></Card>}
  </PageShell>;
}

function Purpose({ icon: Icon, title, text }: { icon: typeof ShieldCheck; title: string; text: string }) { return <Card className="p-5"><Icon className="h-5 w-5 text-teal-400" /><h3 className="mt-4 font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p></Card>; }

