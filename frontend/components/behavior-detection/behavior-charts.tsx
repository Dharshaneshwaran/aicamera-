"use client";

import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { behaviorDistribution, cameraBehavior, dailyBehavior, riskDistribution, weeklyBehavior } from "@/lib/behavior-data";

function TrendChart({ title, data }: { title: string; data: typeof dailyBehavior }) {
  return <Card><CardHeader><CardTitle>{title}</CardTitle></CardHeader><CardContent className="h-60"><ResponsiveContainer width="100%" height="100%"><BarChart data={data}>
    <CartesianGrid stroke="rgba(148,163,184,.12)" vertical={false} /><XAxis dataKey="label" stroke="#94a3b8" /><YAxis stroke="#94a3b8" /><Tooltip /><Legend />
    <Bar dataKey="normal" fill="#2dd4bf" radius={[4, 4, 0, 0]} /><Bar dataKey="risk" fill="#fb7185" radius={[4, 4, 0, 0]} />
  </BarChart></ResponsiveContainer></CardContent></Card>;
}

function Distribution({ title, data }: { title: string; data: { name: string; value: number }[] }) {
  const colors = ["#2dd4bf", "#60a5fa", "#fbbf24", "#fb7185", "#c084fc", "#94a3b8"];
  return <Card><CardHeader><CardTitle>{title}</CardTitle></CardHeader><CardContent className="h-60"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={42} outerRadius={74} paddingAngle={3}>{data.map((item, index) => <Cell key={item.name} fill={colors[index % colors.length]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></CardContent></Card>;
}

export function BehaviorCharts() {
  return <div className="space-y-4">
    <div className="grid gap-4 xl:grid-cols-2"><TrendChart title="Daily Behaviour Analysis" data={dailyBehavior} /><TrendChart title="Weekly Behaviour Analysis" data={weeklyBehavior} /></div>
    <div className="grid gap-4 lg:grid-cols-3"><Distribution title="Behaviour Distribution" data={behaviorDistribution} /><Distribution title="Risk Distribution" data={riskDistribution} />
      <Card><CardHeader><CardTitle>Heatmap</CardTitle></CardHeader><CardContent><div className="grid grid-cols-5 gap-2">{Array.from({ length: 30 }, (_, index) => <div key={index} className="aspect-square rounded-md border border-white/5" title={`Activity ${index + 1}`} style={{ background: `rgba(45,212,191,${0.08 + ((index * 7) % 10) / 12})` }} />)}</div><div className="mt-4 flex justify-between text-xs text-muted-foreground"><span>Low activity</span><span>High activity</span></div></CardContent></Card>
    </div>
    <Card><CardHeader><CardTitle>Camera-wise Behaviour Statistics</CardTitle></CardHeader><CardContent className="h-60"><ResponsiveContainer width="100%" height="100%"><BarChart data={cameraBehavior} layout="vertical"><CartesianGrid stroke="rgba(148,163,184,.12)" horizontal={false} /><XAxis type="number" stroke="#94a3b8" /><YAxis type="category" dataKey="camera" width={100} stroke="#94a3b8" /><Tooltip /><Legend /><Bar dataKey="events" fill="#60a5fa" radius={[0, 4, 4, 0]} /><Bar dataKey="risk" fill="#fb7185" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer></CardContent></Card>
  </div>;
}

