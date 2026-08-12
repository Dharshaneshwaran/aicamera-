import { AlertTriangle, EyeOff, ScanEye, ShieldAlert, UserRoundX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table } from "@/components/ui/table";
import type { EyeHistoryRecord, EyeStatus } from "@/types/eye-analysis";

const statusTone = (status: EyeStatus) => status === "Normal" ? "success" : status === "Possible Fatigue" ? "warning" : "danger";

export function EyeAlertCards() {
  const alerts = [["Possible Fatigue", "Sustained closure and slow blink pattern", AlertTriangle, "warning"], ["Abnormal Eye Movement", "Irregular movement requires review", ShieldAlert, "danger"], ["Low Visibility", "Infrared illumination below threshold", EyeOff, "warning"], ["Eye Tracking Lost", "FaceMesh landmarks unavailable", ScanEye, "info"], ["Unknown Face", "No student identity associated", UserRoundX, "default"]] as const;
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{alerts.map(([title, detail, Icon, tone]) => <Card key={title} className="p-4"><div className="flex items-start justify-between"><Icon className="h-5 w-5 text-amber-400" /><Badge tone={tone}>Ready</Badge></div><p className="mt-4 font-semibold">{title}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{detail}</p></Card>)}</div>;
}

export function EyeHistoryTable({ records }: { records: EyeHistoryRecord[] }) {
  return <Card><CardHeader><div><CardTitle>Eye Analysis History</CardTitle><p className="mt-1 text-sm text-muted-foreground">Stored observations ready for OpenCV and FaceMesh ingestion.</p></div><Badge tone="info">{records.length} records</Badge></CardHeader><CardContent className="overflow-x-auto"><Table><thead><tr><th>Student</th><th>Camera</th><th>Blink Rate</th><th>Pupil Size</th><th>Status</th><th>Timestamp</th></tr></thead><tbody>{records.map((record) => <tr key={record.id}><td className="font-medium">{record.student}</td><td>{record.camera}</td><td>{record.blinkRate}/min</td><td>{record.pupilSize} mm</td><td><Badge tone={statusTone(record.status)}>{record.status}</Badge></td><td>{record.timestamp}</td></tr>)}</tbody></Table></CardContent></Card>;
}

