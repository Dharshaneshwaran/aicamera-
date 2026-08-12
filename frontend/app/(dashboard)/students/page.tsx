"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Eye } from "lucide-react";
import { fetchStudents, safeguardQueryKeys } from "@/services/safeguard";
import { PageShell } from "@/components/page-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table } from "@/components/ui/table";
import { riskLevel } from "@/lib/utils";

export default function StudentsPage() {
  const { data = [] } = useQuery({ queryKey: safeguardQueryKeys.students, queryFn: fetchStudents });
  const [query, setQuery] = useState("");

  const filtered = useMemo(
    () => data.filter((student) => [student.id, student.name, student.department].some((value) => value.toLowerCase().includes(query.toLowerCase()))),
    [data, query],
  );

  return (
    <PageShell
      eyebrow="Students"
      title="Student risk registry"
      description="Review attendance, risk signals, and recent alerts for each monitored student."
      actions={<Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search students" className="w-full sm:w-72" />}
    >
      <Card>
        <CardHeader>
          <CardTitle>All students</CardTitle>
        </CardHeader>
        <CardContent className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <Table>
              <thead className="bg-muted/35 text-left text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                <tr className="border-b border-border">
                  {["Student", "ID", "Department", "Year", "Attendance", "Risk Score", "Last Alert", "Actions"].map((header) => (
                    <th key={header} className="px-3 py-2.5 font-medium">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((student) => (
                  <tr key={student.id} className="border-b border-border/70 transition-colors hover:bg-muted/25">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/15 text-[12px] font-semibold text-blue-600 ring-1 ring-blue-500/20 dark:text-blue-200">
                          {student.photo}
                        </div>
                        <div>
                          <p className="text-[13px] font-medium text-foreground">{student.name}</p>
                          <p className="text-xs text-muted-foreground">Monitored student</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-[13px] text-muted-foreground">{student.id}</td>
                    <td className="px-3 py-2.5 text-[13px] text-muted-foreground">{student.department}</td>
                    <td className="px-3 py-2.5 text-[13px] text-muted-foreground">{student.year}</td>
                    <td className="px-3 py-2.5 text-[13px] text-muted-foreground">{student.attendance}%</td>
                    <td className="px-3 py-2.5">
                      <Badge tone={riskLevel(student.riskScore) === "critical" ? "danger" : riskLevel(student.riskScore) === "high" ? "warning" : "info"}>
                        {student.riskScore}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-[13px] text-muted-foreground">{student.lastAlert}</td>
                    <td className="px-3 py-2.5">
                      <Link href={`/students/${student.id}`}>
                        <Button type="button" variant="secondary" size="sm">
                          <Eye className="mr-2 h-4 w-4" />
                          View profile
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </PageShell>
  );
}

