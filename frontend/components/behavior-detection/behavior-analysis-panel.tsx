import { AlertTriangle, Clock3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { BehaviorEvent, BehaviorPerson, RiskLevel } from "@/types/behavior";

const tone = (risk: RiskLevel) => risk === "Critical" ? "danger" : risk === "High" ? "warning" : risk === "Medium" ? "info" : "success";

export function BehaviorAnalysisPanel({ people }: { people: BehaviorPerson[] }) {
  return <Card><CardHeader><CardTitle>AI Behaviour Analysis</CardTitle><Badge tone="success">Monitoring</Badge></CardHeader><CardContent className="space-y-3">
    {people.map((person) => <div key={person.trackingId} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center justify-between"><p className="font-semibold">{person.trackingId}</p><Badge tone={tone(person.riskLevel)}>{person.riskLevel}</Badge></div>
      <p className="mt-2 text-lg font-medium">{person.behavior}</p><p className="mt-1 text-xs text-muted-foreground">Confidence {Math.round(person.confidence * 100)}% · {person.camera} · {person.timestamp}</p>
    </div>)}
  </CardContent></Card>;
}

export function BehaviorTimeline({ events }: { events: BehaviorEvent[] }) {
  return <Card><CardHeader><CardTitle>Behaviour Timeline</CardTitle><Badge tone="info">Today</Badge></CardHeader><CardContent className="space-y-4">
    {events.map((event) => <div key={event.id} className="relative border-l border-teal-500/30 pl-5">
      <span className="absolute -left-1.5 top-1 h-3 w-3 rounded-full bg-teal-400" />
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-medium">{event.behavior} · {event.trackingId}</p><Badge tone={tone(event.riskLevel)}>{event.riskLevel}</Badge></div>
      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><Clock3 className="h-3 w-3" />{event.timestamp} · {event.camera}</p>
      {event.alert && <p className="mt-2 flex items-center gap-2 text-sm text-amber-300"><AlertTriangle className="h-4 w-4" />{event.alert}</p>}
    </div>)}
  </CardContent></Card>;
}
