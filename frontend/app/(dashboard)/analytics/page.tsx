"use client";

import { useQuery } from "@tanstack/react-query";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from "recharts";
import { fetchAnalytics, safeguardQueryKeys } from "@/services/safeguard";
import { PageShell } from "@/components/page-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AnalyticsPage() {
  const { data } = useQuery({ queryKey: safeguardQueryKeys.analytics, queryFn: fetchAnalytics });

  return (
    <PageShell
      eyebrow="Analytics"
      title="Operational analytics"
      description="Review alert trends, risk distribution, department patterns, and camera performance in one place."
      actions={<Badge tone="info">Updated just now</Badge>}
    >
      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle>Daily, weekly, monthly alerts</CardTitle>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.alertTrend ?? []}>
                <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                <XAxis dataKey="label" stroke="rgba(148,163,184,0.8)" />
                <YAxis stroke="rgba(148,163,184,0.8)" />
                <Tooltip />
                <Legend />
                <Bar dataKey="alerts" fill="#60a5fa" radius={[12, 12, 0, 0]} />
                <Bar dataKey="resolved" fill="#34d399" radius={[12, 12, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Risk distribution</CardTitle>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data?.riskDistribution ?? []} dataKey="value" nameKey="name" innerRadius={70} outerRadius={120} paddingAngle={3}>
                  {(data?.riskDistribution ?? []).map((entry, index) => (
                    <Cell key={entry.name} fill={["#60a5fa", "#38bdf8", "#fbbf24", "#fb7185"][index % 4]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Department-wise statistics</CardTitle>
          </CardHeader>
          <CardContent className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.departmentStats ?? []} layout="vertical">
                <CartesianGrid stroke="rgba(255,255,255,0.08)" horizontal={false} />
                <XAxis type="number" stroke="rgba(148,163,184,0.8)" />
                <YAxis type="category" dataKey="department" width={130} stroke="rgba(148,163,184,0.8)" />
                <Tooltip />
                <Bar dataKey="alerts" fill="#38bdf8" radius={[0, 12, 12, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Heatmap</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-3 text-xs sm:grid-cols-6">
              {data?.heatmapCells.map((cell) => (
                <div
                  key={`${cell.day}-${cell.hour}`}
                  className="rounded-xl border border-white/8 px-3 py-3 text-center"
                  style={{
                    backgroundColor: `rgba(59, 130, 246, ${Math.max(0.08, cell.value / 25)})`,
                  }}
                >
                  <p className="text-muted-foreground">{cell.day}</p>
                  <p className="mt-1 font-medium text-foreground">{cell.hour}:00</p>
                  <p className="mt-1 text-blue-200">{cell.value}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}


