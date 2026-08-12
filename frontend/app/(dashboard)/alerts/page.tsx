"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Eye, CheckCircle2, SlidersHorizontal } from "lucide-react";
import { fetchAlerts, safeguardQueryKeys } from "@/services/safeguard";
import { PageShell } from "@/components/page-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/dialog";
import { Table } from "@/components/ui/table";
import { cn, riskLevel } from "@/lib/utils";
import { toast } from "sonner";

export default function AlertsPage() {
  const { data = [] } = useQuery({ queryKey: safeguardQueryKeys.alerts, queryFn: fetchAlerts });
  const [query, setQuery] = useState("");
  const [activeAlert, setActiveAlert] = useState<(typeof data)[number] | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 4;

  const filtered = useMemo(
    () =>
      data.filter((alert) =>
        [alert.id, alert.studentId, alert.camera, alert.status, alert.type].some((value) =>
          value.toLowerCase().includes(query.toLowerCase()),
        ),
      ),
    [data, query],
  );

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <PageShell
      eyebrow="Incident response"
      title="Alerts queue"
      description="Search, filter, and resolve student safety alerts with full incident context."
      actions={
        <>
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search alerts" className="w-72" />
          <Button type="button" variant="secondary">
            <SlidersHorizontal className="mr-2 h-4 w-4" />
            Filter
          </Button>
        </>
      }
    >
      <Card>
        <CardHeader>
          <CardTitle>Alert registry</CardTitle>
        </CardHeader>
        <CardContent className="overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <thead className="text-left text-xs uppercase tracking-[0.24em] text-muted-foreground">
                <tr className="border-b border-white/8">
                  {["Alert ID", "Student ID", "Camera", "Time", "Risk Score", "Status", "Actions"].map((header) => (
                    <th key={header} className="px-4 py-4 font-medium">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paged.map((alert) => (
                  <tr key={alert.id} className="border-b border-white/6">
                    <td className="px-4 py-4 font-medium text-foreground">{alert.id}</td>
                    <td className="px-4 py-4 text-muted-foreground">{alert.studentId}</td>
                    <td className="px-4 py-4 text-muted-foreground">{alert.camera}</td>
                    <td className="px-4 py-4 text-muted-foreground">{alert.time}</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <span className="font-medium text-foreground">{alert.riskScore}</span>
                        <div className="h-2 w-24 rounded-full bg-white/8">
                          <div
                            className={cn(
                              "h-2 rounded-full",
                              riskLevel(alert.riskScore) === "critical"
                                ? "bg-rose-400"
                                : riskLevel(alert.riskScore) === "high"
                                  ? "bg-amber-400"
                                  : "bg-blue-400",
                            )}
                            style={{ width: `${alert.riskScore}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <Badge tone={alert.status === "Resolved" ? "success" : alert.status === "Investigating" ? "warning" : "danger"}>
                        {alert.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <Button type="button" variant="secondary" size="sm" onClick={() => setActiveAlert(alert)}>
                          <Eye className="mr-2 h-4 w-4" />
                          View Details
                        </Button>
                        <Button type="button" variant="default" size="sm" onClick={() => toast.success(`${alert.id} marked as resolved`)}>
                          <CheckCircle2 className="mr-2 h-4 w-4" />
                          Resolve
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
          <div className="mt-6 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, filtered.length)} of {filtered.length} alerts
            </p>
            <div className="flex items-center gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => setPage((value) => Math.max(1, value - 1))}>
                Previous
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={() => setPage((value) => Math.min(Math.ceil(filtered.length / pageSize), value + 1))}>
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Modal
        open={Boolean(activeAlert)}
        onOpenChange={(open) => !open && setActiveAlert(null)}
        title={activeAlert?.id ?? "Alert details"}
        description={activeAlert ? `${activeAlert.type} detected near ${activeAlert.camera}` : undefined}
      >
        {activeAlert ? (
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Student ID</p>
                <p className="mt-2 text-sm text-foreground">{activeAlert.studentId}</p>
              </div>
              <div className="rounded-2xl bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Risk Score</p>
                <p className="mt-2 text-sm text-foreground">{activeAlert.riskScore}/100</p>
              </div>
            </div>
            <Button type="button" className="w-full" onClick={() => toast.success("Incident forwarded to the response team")}>
              Escalate response
            </Button>
          </div>
        ) : null}
      </Modal>
    </PageShell>
  );
}

