"use client";

import { Aperture, BookOpen, Eye, Radio } from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RealEyeLiveFeed } from "@/components/eye-analysis/real-eye-live-feed";
import { EyeMeasurementLimits } from "@/components/eye-analysis/eye-measurement-limits";

export default function EyeMonitoringPage() {
  return <PageShell eyebrow="Future Module Pilot" title="Eye Monitoring" description="Assistive eye-movement observations for staff review; non-diagnostic and not evidence of drug use."
    actions={<><Badge tone="success"><Radio className="mr-1 h-3 w-3" />Camera ready</Badge><Badge tone="warning"><Aperture className="mr-1 h-3 w-3" />IR adapter pending</Badge><Badge tone="info"><Eye className="mr-1 h-3 w-3" />Human verification required</Badge></>}>
    <RealEyeLiveFeed />
    <EyeMeasurementLimits />
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Research context</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">Background information only - not an active detection model.</p>
        </div>
        <Badge tone="info"><BookOpen className="mr-1 h-3 w-3" />Reference</Badge>
      </CardHeader>
      <CardContent>
        <p className="text-sm leading-6 text-muted-foreground">
          An Edith Cowan University driving-simulator study reported 75% accuracy for three alcohol-impairment categories using RGB video with 60 participants.
          This research is not a diagnostic tool and is not used by this system to determine a person&apos;s substance use or impairment.
        </p>
        <a className="mt-3 inline-flex text-sm font-medium text-teal-600 underline underline-offset-4 hover:text-teal-500 dark:text-teal-400" href="https://ro.ecu.edu.au/ecuworks2022-2026/4257/" target="_blank" rel="noreferrer">
          Read the ECU research record
        </a>
      </CardContent>
    </Card>
  </PageShell>;
}

