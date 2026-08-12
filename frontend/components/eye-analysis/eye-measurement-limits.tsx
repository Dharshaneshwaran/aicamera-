import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function EyeMeasurementLimits() {
  const rows = [
    ["Face and eye regions", "Measured live", true],
    ["Detection confidence", "Measured live", true],
    ["Lighting quality", "Measured live", true],
    ["Pupil diameter", "Image pixels only", true],
    ["Blink rate", "Measured over live session", true],
    ["Fatigue", "Heuristic signal only", true],
    ["Drug impairment", "Not assessed", false],
    ["Medical status", "Not assessed", false],
  ] as const;
  return <Card><CardHeader><div><CardTitle>Measurement Validity</CardTitle><p className="mt-1 text-sm text-muted-foreground">The previous demo metrics have been removed. Only outputs produced by the active OpenCV frame detector remain.</p></div><Badge tone="warning">Non-diagnostic</Badge></CardHeader><CardContent><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{rows.map(([name, value, measured]) => <div key={name} className="rounded-2xl border border-border bg-muted/30 p-4"><div className="flex items-center justify-between">{measured ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <AlertTriangle className="h-4 w-4 text-amber-400" />}<Badge tone={measured ? "success" : "default"}>{measured ? "Available" : "Unavailable"}</Badge></div><p className="mt-3 font-medium">{name}</p><p className="mt-1 text-sm text-muted-foreground">{value}</p></div>)}</div><p className="mt-4 text-xs leading-5 text-amber-500">A normal webcam cannot safely determine whether a person is drug-impaired. That requires a validated protocol, appropriate hardware, consent, and qualified human review.</p></CardContent></Card>;
}

