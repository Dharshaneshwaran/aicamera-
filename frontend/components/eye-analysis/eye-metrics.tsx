import { Activity, CircleGauge, Eye, Lightbulb, Move, ScanEye, Timer, Waves } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { EyeAnalysisSnapshot } from "@/types/eye-analysis";

export function EyeMetricsGrid({ snapshot }: { snapshot: EyeAnalysisSnapshot }) {
  const m = snapshot.metrics;
  const metrics = [
    ["Pupil Diameter", `${m.pupilDiameter} mm`, CircleGauge], ["Blink Rate", `${m.blinkRate}/min`, Activity],
    ["Eye Closure Duration", `${m.eyeClosureDuration}s`, Timer], ["Eye Movement", m.eyeMovement, Move],
    ["Eye Tracking", m.eyeTracking, ScanEye], ["Gaze Direction", m.gazeDirection, Eye],
    ["Eye Stability", `${m.eyeStability}%`, Waves], ["Pupil Symmetry", `${m.pupilSymmetry}%`, CircleGauge],
    ["Blink Confidence", `${m.blinkConfidence}%`, Activity], ["Lighting Quality", `${m.lightingQuality}%`, Lightbulb],
  ] as const;
  return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{metrics.map(([label, value, Icon]) => <Card key={label} className="p-4"><div className="flex items-center justify-between"><p className="text-[11px] uppercase tracking-[.14em] text-muted-foreground">{label}</p><Icon className="h-4 w-4 text-teal-400" /></div><p className="mt-3 text-xl font-semibold">{value}</p></Card>)}</div>;
}

export function CurrentEyeStatus({ snapshot }: { snapshot: EyeAnalysisSnapshot }) {
  const statuses = ["Normal", "Eyes Closed", "Rapid Blinking", "Slow Blinking", "Looking Away", "Possible Fatigue", "Abnormal Eye Movement"];
  return <Card><CardHeader><CardTitle>Current Eye Status</CardTitle><Badge tone="success">{Math.round(snapshot.confidence * 100)}% confidence</Badge></CardHeader><CardContent><div className="rounded-2xl border border-teal-400/20 bg-teal-500/8 p-5"><p className="text-2xl font-semibold text-teal-300">{snapshot.status}</p><p className="mt-1 text-sm text-muted-foreground">Gaze {snapshot.metrics.gazeDirection.toLowerCase()} · tracking {snapshot.metrics.eyeTracking.toLowerCase()}</p></div><div className="mt-4 flex flex-wrap gap-2">{statuses.map((status) => <Badge key={status} tone={status === snapshot.status ? "success" : "default"}>{status}</Badge>)}</div></CardContent></Card>;
}
