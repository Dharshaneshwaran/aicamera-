"use client";
import { Activity, Radio } from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { RealBehaviorMonitor } from "@/components/behavior-detection/real-behavior-monitor";

export default function BehaviorMonitoringPage() {
  return <PageShell eyebrow="Future Module Pilot" title="Behavior Monitoring"
    description="Assistive pose observations for staff review. This pilot never makes disciplinary conclusions."
    actions={<><Badge tone="success"><Radio className="mr-1 h-3 w-3" />Camera ready</Badge><Badge tone="info"><Activity className="mr-1 h-3 w-3" />MediaPipe Pose</Badge><Badge tone="warning">Human verification required</Badge></>}>
    <RealBehaviorMonitor />
  </PageShell>;
}

