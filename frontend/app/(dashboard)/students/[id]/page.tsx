"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fetchStudentProfile, safeguardQueryKeys, fetchStudents } from "@/services/safeguard";
import { PageShell } from "@/components/page-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { riskLevel } from "@/lib/utils";

export default function StudentProfilePage() {
  const params = useParams<{ id: string }>();
  const studentId = params.id;
  const { data: allStudents } = useQuery({
    queryKey: safeguardQueryKeys.students,
    queryFn: fetchStudents,
  });
  const studentRecord = allStudents?.find((s) => s.id === studentId);
  const backendId = studentRecord?.id;
  const numericId = backendId ? parseInt(backendId.replace("ST-", ""), 10) : parseInt(studentId.replace("ST-", ""), 10);
  const { data } = useQuery({
    queryKey: [...safeguardQueryKeys.students, studentId],
    queryFn: () => fetchStudentProfile(isNaN(numericId) ? studentId : String(numericId)),
    enabled: !!studentId,
  });

  if (!data) return null;

  return (
    <PageShell
      eyebrow="Student profile"
      title={`${data.name} • ${data.id}`}
      description={`${data.department} • ${data.year} • risk level ${riskLevel(data.riskScore)}`}
      actions={<Badge tone={riskLevel(data.riskScore) === "critical" ? "danger" : riskLevel(data.riskScore) === "high" ? "warning" : "info"}>{data.riskScore}/100 risk</Badge>}
    >
      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Personal information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-blue-500/15 text-xl font-semibold text-blue-200 ring-1 ring-blue-400/20">
                {data.photo}
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">{data.name}</p>
                <p className="text-muted-foreground">{data.email}</p>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl bg-white/5 p-4">
                <p className="text-muted-foreground">Phone</p>
                <p className="mt-1 text-foreground">{data.phone}</p>
              </div>
              <div className="rounded-2xl bg-white/5 p-4">
                <p className="text-muted-foreground">Parent</p>
                <p className="mt-1 text-foreground">{data.parentName}</p>
                <p className="text-xs text-muted-foreground">{data.parentPhone}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button type="button" variant="secondary">Teacher notes</Button>
              <Button type="button" variant="secondary">Reports</Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Attendance</CardTitle>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.attendanceHistory}>
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                  <XAxis dataKey="label" stroke="rgba(148,163,184,0.8)" />
                  <YAxis stroke="rgba(148,163,184,0.8)" />
                  <Tooltip />
                  <Area type="monotone" dataKey="value" stroke="#60a5fa" fill="rgba(96,165,250,0.15)" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Alert history</CardTitle>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.alertHistory}>
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                  <XAxis dataKey="date" stroke="rgba(148,163,184,0.8)" />
                  <YAxis stroke="rgba(148,163,184,0.8)" />
                  <Tooltip />
                  <Bar dataKey="count" fill="#38bdf8" radius={[12, 12, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle>Reports</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.aiReports.map((report) => (
              <div key={report.label} className="rounded-2xl bg-white/5 p-4">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-foreground">{report.label}</p>
                  <span className="text-sm text-muted-foreground">{report.score}%</span>
                </div>
                <div className="mt-3 h-2 rounded-full bg-white/8">
                  <div className="h-2 rounded-full bg-gradient-to-r from-blue-400 to-cyan-300" style={{ width: `${report.score}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Teacher notes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.teacherNotes.map((note) => (
              <div key={note.id} className="rounded-2xl border border-white/8 bg-white/4 p-4">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-foreground">{note.author}</p>
                  <span className="text-xs text-muted-foreground">{note.date}</span>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{note.note}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Parent info</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p className="text-foreground">{data.parentName}</p>
            <p>{data.parentPhone}</p>
            <p>Notifications are enabled for critical escalation events.</p>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  );
}

