"use client";

import { Area, AreaChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { blinkTrend, movementTimeline, pupilTrend } from "@/lib/eye-analysis-data";

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return <Card><CardHeader><CardTitle>{title}</CardTitle></CardHeader><CardContent className="h-56">{children}</CardContent></Card>;
}

export function EyeCharts() {
  return <div className="grid gap-4 lg:grid-cols-2">
    <ChartCard title="Blink Rate"><ResponsiveContainer width="100%" height="100%"><AreaChart data={blinkTrend}><CartesianGrid stroke="rgba(148,163,184,.12)" vertical={false} /><XAxis dataKey="label" stroke="#94a3b8" /><YAxis stroke="#94a3b8" /><Tooltip /><Area dataKey="value" stroke="#2dd4bf" fill="rgba(45,212,191,.18)" /></AreaChart></ResponsiveContainer></ChartCard>
    <ChartCard title="Pupil Size"><ResponsiveContainer width="100%" height="100%"><LineChart data={pupilTrend}><CartesianGrid stroke="rgba(148,163,184,.12)" vertical={false} /><XAxis dataKey="label" stroke="#94a3b8" /><YAxis domain={[2, 5]} stroke="#94a3b8" /><Tooltip /><Legend /><Line dataKey="left" stroke="#60a5fa" strokeWidth={2} /><Line dataKey="right" stroke="#f472b6" strokeWidth={2} /></LineChart></ResponsiveContainer></ChartCard>
    <ChartCard title="Eye Movement Timeline"><ResponsiveContainer width="100%" height="100%"><LineChart data={movementTimeline}><CartesianGrid stroke="rgba(148,163,184,.12)" vertical={false} /><XAxis dataKey="label" stroke="#94a3b8" /><YAxis stroke="#94a3b8" /><Tooltip /><Legend /><Line dataKey="horizontal" stroke="#c084fc" strokeWidth={2} /><Line dataKey="vertical" stroke="#fbbf24" strokeWidth={2} /></LineChart></ResponsiveContainer></ChartCard>
    <ChartCard title="Historical Analysis"><ResponsiveContainer width="100%" height="100%"><AreaChart data={blinkTrend}><CartesianGrid stroke="rgba(148,163,184,.12)" vertical={false} /><XAxis dataKey="label" stroke="#94a3b8" /><YAxis stroke="#94a3b8" /><Tooltip /><Area dataKey="value" stroke="#60a5fa" fill="rgba(96,165,250,.18)" /></AreaChart></ResponsiveContainer></ChartCard>
  </div>;
}

