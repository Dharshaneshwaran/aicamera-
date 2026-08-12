"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, Camera, ShieldCheck, Sparkles, Users } from "lucide-react";
import { fetchDashboardSummary, safeguardQueryKeys } from "@/services/safeguard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MetricCard } from "@/components/metric-card";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { riskLevel } from "@/lib/utils";
import { toast } from "sonner";

export default function DashboardPage() {
  const { data } = useQuery({
    queryKey: safeguardQueryKeys.dashboard,
    queryFn: fetchDashboardSummary,
  });

  const trend = useMemo(
    () =>
      data?.alertTrend.map((item) => ({
        ...item,
        risk: Math.round((item.critical * 9 + item.alerts * 2) / 3),
      })) ?? [],
    [data?.alertTrend],
  );

  return (
    <PageShell
      eyebrow="Overview"
      title="Overview of student safety operations"
      description="Review current alerts, camera health, and follow-up work in one place."
      actions={
        <>
          <Badge tone="info">Live system</Badge>
          <Button type="button" variant="secondary" onClick={() => toast.success("Dashboard refreshed")}>
            Refresh
          </Button>
        </>
      }
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total Students" value="2,482" change="+12.4%" trend="up" icon={Users} />
        <MetricCard label="Active Cameras" value="38" change="+3" trend="up" icon={Camera} />
        <MetricCard label="Alerts today" value="17" change="-8%" trend="down" icon={AlertTriangle} />
        <MetricCard label="Active Monitoring" value="94%" change="+2.1%" trend="up" icon={ShieldCheck} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.8fr_1fr]">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>Alert trend overview</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">Daily volume versus resolved incidents</p>
              </div>
              <Sparkles className="h-5 w-5 text-teal-300" />
            </CardHeader>
            <CardContent className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend}>
                  <defs>
                    <linearGradient id="alertsArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#14b8a6" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} stroke="rgba(148,163,184,0.8)" />
                  <YAxis tickLine={false} axisLine={false} stroke="rgba(148,163,184,0.8)" />
                  <Tooltip
                    contentStyle={{
                      background: "#0b0f17",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 16,
                    }}
                  />
                  <Legend />
                  <Area type="monotone" dataKey="alerts" stroke="#14b8a6" fill="url(#alertsArea)" strokeWidth={2} />
                  <Line type="monotone" dataKey="resolved" stroke="#5eead4" strokeWidth={2.25} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Observation review priority</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">AI observations awaiting staff context and verification</p>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              ["Block C corridor", 91, "Urgent review"],
              ["North gate", 73, "Attention"],
              ["Hostel lobby", 68, "Routine review"],
            ].map(([label, score, tag]) => (
              <div key={label as string} className="rounded-xl border border-white/8 bg-white/4 p-3">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-foreground">{label as string}</p>
                  <Badge tone={riskLevel(score as number) === "critical" ? "danger" : riskLevel(score as number) === "high" ? "warning" : "info"}>
                    {tag as string}
                  </Badge>
                </div>
                <div className="mt-3 h-2 rounded-full bg-white/8">
                  <div className="h-2 rounded-full bg-gradient-to-r from-teal-400 to-emerald-300" style={{ width: `${score}%` }} />
                </div>
                <div className="mt-2 flex items-center justify-between text-sm text-muted-foreground">
                  <span>Review priority</span>
                  <span>{score as number}/100</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Recent activity</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">Events generated by the monitoring pipeline</p>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {data?.activities.map((item) => (
              <div key={item.id} className="flex items-start gap-4 rounded-xl border border-white/8 bg-white/4 p-3">
                <div className="mt-1 h-2.5 w-2.5 rounded-full bg-teal-400" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-4">
                    <p className="font-medium text-foreground">{item.title}</p>
                    <span className="text-xs text-muted-foreground">{item.time}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{item.detail}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Camera status</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">System availability and live confidence</p>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {data?.cameras.map((camera) => (
              <div key={camera.id} className="rounded-xl border border-white/8 bg-white/4 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-foreground">{camera.name}</p>
                    <p className="text-sm text-muted-foreground">{camera.zone}</p>
                  </div>
                  <Badge tone={camera.status === "Live" ? "success" : camera.status === "Watching" ? "info" : "danger"}>
                    {camera.status}
                  </Badge>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                  <div className="rounded-xl bg-black/20 p-3">
                    <p className="text-muted-foreground">FPS</p>
                    <p className="mt-1 font-semibold text-foreground">{camera.fps}</p>
                  </div>
                  <div className="rounded-xl bg-black/20 p-3">
                    <p className="text-muted-foreground">Confidence</p>
                    <p className="mt-1 font-semibold text-foreground">{camera.confidence}%</p>
                  </div>
                  <div className="rounded-xl bg-black/20 p-3">
                    <p className="text-muted-foreground">Detections</p>
                    <p className="mt-1 font-semibold text-foreground">{camera.activeDetections}</p>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}










