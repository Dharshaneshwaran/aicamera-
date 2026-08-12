import { Activity, Footprints, Gauge, PersonStanding, ShieldCheck, Timer, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { BehaviorMetric } from "@/types/behavior";

const icons = [Gauge, Activity, ShieldCheck, Footprints, PersonStanding, Activity, ShieldCheck, Timer, Timer, Gauge, Users];

export function BehaviorMetricGrid({ metrics }: { metrics: BehaviorMetric[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {metrics.map((metric, index) => {
        const Icon = icons[index % icons.length];
        return (
          <Card key={metric.label} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">{metric.label}</p>
                <p className="mt-2 text-2xl font-semibold text-foreground">{metric.value}</p>
              </div>
              <div className="rounded-xl bg-teal-500/10 p-2 text-teal-400"><Icon className="h-4 w-4" /></div>
            </div>
            <Badge tone={metric.tone} className="mt-3">{metric.detail}</Badge>
          </Card>
        );
      })}
    </div>
  );
}
