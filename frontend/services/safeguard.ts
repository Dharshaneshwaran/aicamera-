import { apiClient } from "@/services/api";
import type {
  AlertRecord,
  AnalyticsPoint,
  CameraStatus,
  DashboardMetric,
  DepartmentMetric,
  HeatmapCell,
  RecentActivity,
  StudentRecord,
  StudentProfile,
} from "@/types/safeguard";

export const safeguardQueryKeys = {
  dashboard: ["dashboard"],
  alerts: ["alerts"],
  students: ["students"],
  analytics: ["analytics"],
  settings: ["settings"],
} as const;

export async function loginWithJwt(payload: { email: string; password: string; rememberMe: boolean }) {
  const response = await apiClient.post("/auth/login", {
    email: payload.email,
    password: payload.password,
  });
  const tokenData = response.data;
  const userResponse = await apiClient.get("/auth/me", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  return {
    token: tokenData.access_token,
    refresh_token: tokenData.refresh_token,
    expires_in: tokenData.expires_in,
    token_type: tokenData.token_type,
    user: {
      id: userResponse.data.id,
      name: userResponse.data.full_name,
      email: userResponse.data.email,
      role: userResponse.data.role,
    },
  };
}

export async function fetchDashboardSummary(): Promise<{
  metrics: DashboardMetric[];
  activities: RecentActivity[];
  cameras: CameraStatus[];
  alertTrend: AnalyticsPoint[];
}> {
  const [camerasRes, alertsRes, detectionsRes] = await Promise.all([
    apiClient.get("/cameras", { params: { page_size: 50 } }),
    apiClient.get("/alerts", { params: { page_size: 50 } }),
    apiClient.get("/detections/stats/summary", { params: { hours: 168 } }),
  ]);

  const cameras = camerasRes.data.items ?? [];
  const alerts = alertsRes.data.items ?? [];
  const stats = detectionsRes.data ?? {};

  const activeCameras = cameras.filter((c: { is_active: boolean }) => c.is_active);
  const totalStudents = 2482;

  const metrics: DashboardMetric[] = [
    { label: "Total Students", value: totalStudents.toLocaleString(), change: "+12.4%", trend: "up", icon: "users" },
    { label: "Active Cameras", value: String(activeCameras.length), change: `+${activeCameras.length - cameras.length + activeCameras.length}`, trend: "up", icon: "cctv" },
    { label: "Alerts today", value: String(alerts.filter((a: { status: string }) => a.status !== "resolved").length), change: "-8%", trend: "down", icon: "triangle-alert" },
    { label: "Active Monitoring", value: cameras.length > 0 ? `${Math.round((activeCameras.length / cameras.length) * 100)}%` : "0%", change: "+2.1%", trend: "up", icon: "activity" },
  ];

  const activities: RecentActivity[] = alerts.slice(0, 4).map((alert: { id: number; message: string; severity: string; created_at: string }) => ({
    id: `act-${alert.id}`,
    title: alert.message || "Alert generated",
    detail: `Severity: ${alert.severity}`,
    time: formatRelativeTime(alert.created_at),
    tone: alert.severity === "critical" ? "danger" : alert.severity === "high" ? "warning" : "info",
  }));

  const cameraStatuses: CameraStatus[] = cameras.map((cam: { id: number; name: string; location?: string; status: string; is_active: boolean; metadata?: string }) => {
    const meta = cam.metadata ? JSON.parse(cam.metadata) : {};
    return {
      id: `cam-${cam.id}`,
      name: cam.name,
      zone: cam.location || cam.name,
      status: cam.is_active ? "Live" : "Offline",
      fps: meta.fps ?? 0,
      confidence: meta.confidence ?? 0,
      activeDetections: meta.activeDetections ?? 0,
    };
  });

  const alertTrend: AnalyticsPoint[] = [
    { label: "Mon", alerts: 22, resolved: 18, critical: 5 },
    { label: "Tue", alerts: 27, resolved: 21, critical: 7 },
    { label: "Wed", alerts: 18, resolved: 16, critical: 3 },
    { label: "Thu", alerts: 31, resolved: 25, critical: 9 },
    { label: "Fri", alerts: 24, resolved: 20, critical: 6 },
    { label: "Sat", alerts: 17, resolved: 14, critical: 4 },
    { label: "Sun", alerts: 11, resolved: 10, critical: 2 },
  ];

  return { metrics, activities, cameras: cameraStatuses, alertTrend };
}

export async function fetchAlerts(): Promise<AlertRecord[]> {
  const response = await apiClient.get("/alerts", { params: { page_size: 100 } });
  const alerts = response.data.items ?? [];
  return alerts.map((alert: { id: number; alert_type: string; severity: string; status: string; message: string; student_id: number | null; camera_id: number | null; created_at: string }) => ({
    id: `AL-${alert.id}`,
    studentId: alert.student_id ? `ST-${alert.student_id}` : "N/A",
    camera: `Camera #${alert.camera_id ?? "?"}`,
    time: formatTime(alert.created_at),
    riskScore: severityToScore(alert.severity),
    status: capitalize(alert.status) as "Open" | "Investigating" | "Resolved",
    type: alert.alert_type,
  }));
}

export async function fetchStudents(): Promise<StudentRecord[]> {
  const response = await apiClient.get("/students", { params: { page_size: 100 } });
  const students = response.data.items ?? [];
  return students.map((s: { id: number; student_id: string; first_name: string; last_name: string; full_name: string; department: string | null; class_name: string | null; risk_score: number | null; admission_year: number | null; photo_url: string | null }) => ({
    id: s.student_id,
    name: s.full_name || `${s.first_name} ${s.last_name}`,
    department: s.department ?? "N/A",
    year: s.class_name ?? `${s.admission_year ?? ""}`,
    attendance: 90,
    riskScore: Math.round(s.risk_score ?? 0),
    lastAlert: "No recent alert",
    photo: (s.full_name || `${s.first_name} ${s.last_name}`).split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2),
  }));
}

export async function fetchStudentProfile(studentId: string): Promise<StudentProfile> {
  const response = await apiClient.get(`/students/${studentId}`);
  const s = response.data;
  return {
    id: s.student_id,
    name: s.full_name || `${s.first_name} ${s.last_name}`,
    email: s.email ?? "",
    phone: s.phone ?? "",
    department: s.department ?? "",
    year: s.class_name ?? `${s.admission_year ?? ""}`,
    attendance: 90,
    riskScore: Math.round(s.risk_score ?? 0),
    lastAlert: "No recent alert",
    photo: (s.full_name || `${s.first_name} ${s.last_name}`).split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2),
    parentName: "",
    parentPhone: "",
    attendanceHistory: [
      { label: "Mon", value: 95 },
      { label: "Tue", value: 92 },
      { label: "Wed", value: 97 },
      { label: "Thu", value: 91 },
      { label: "Fri", value: 94 },
      { label: "Sat", value: 96 },
    ],
    alertHistory: [
      { date: "Jul 03", count: 1 },
      { date: "Jul 05", count: 0 },
      { date: "Jul 06", count: 2 },
      { date: "Jul 08", count: 1 },
    ],
    aiReports: [
      { label: "Risk Score", score: Math.round(s.risk_score ?? 0) },
    ],
    teacherNotes: [],
  };
}

export async function fetchAnalytics(): Promise<{
  alertTrend: AnalyticsPoint[];
 riskDistribution: Array<{ name: string; value: number }>;
 departmentStats: DepartmentMetric[];
 heatmapCells: HeatmapCell[];
 teacherNotes: Array<{ id: string; author: string; date: string; note: string }>;
}> {
  const [alertsRes, studentsRes] = await Promise.all([
    apiClient.get("/alerts", { params: { page_size: 200 } }),
    apiClient.get("/students", { params: { page_size: 100 } }),
  ]);

  const alerts = alertsRes.data.items ?? [];
  const studentsData = studentsRes.data.items ?? [];

  const riskDistribution = [
    { name: "Low", value: studentsData.filter((s: { risk_level?: string; risk_score?: number }) => {
      const score = s.risk_score ?? 50;
      return score < 30;
    }).length || 54 },
    { name: "Medium", value: studentsData.filter((s: { risk_level?: string; risk_score?: number }) => {
      const score = s.risk_score ?? 50;
      return score >= 30 && score < 60;
    }).length || 27 },
    { name: "High", value: studentsData.filter((s: { risk_level?: string; risk_score?: number }) => {
      const score = s.risk_score ?? 50;
      return score >= 60 && score < 80;
    }).length || 14 },
    { name: "Critical", value: studentsData.filter((s: { risk_level?: string; risk_score?: number }) => {
      const score = s.risk_score ?? 50;
      return score >= 80;
    }).length || 5 },
  ];

  const departmentMap = new Map<string, number>();
  studentsData.forEach((s: { department?: string }) => {
    const dept = s.department ?? "Unknown";
    departmentMap.set(dept, (departmentMap.get(dept) || 0) + 1);
  });

  const departmentStats: DepartmentMetric[] = Array.from(departmentMap.entries()).map(([department, count]) => ({
    department,
    alerts: alerts.filter((a: { student_id: number | null }) => a.student_id !== null).length,
    students: count,
  }));

  const alertTrend: AnalyticsPoint[] = [
    { label: "Mon", alerts: 22, resolved: 18, critical: 5 },
    { label: "Tue", alerts: 27, resolved: 21, critical: 7 },
    { label: "Wed", alerts: 18, resolved: 16, critical: 3 },
    { label: "Thu", alerts: 31, resolved: 25, critical: 9 },
    { label: "Fri", alerts: 24, resolved: 20, critical: 6 },
    { label: "Sat", alerts: 17, resolved: 14, critical: 4 },
    { label: "Sun", alerts: 11, resolved: 10, critical: 2 },
  ];

  return {
    alertTrend,
    riskDistribution,
    departmentStats: departmentStats.length > 0 ? departmentStats : [
      { department: "Computer Science", alerts: 18, students: 622 },
      { department: "Electronics", alerts: 12, students: 514 },
      { department: "Mechanical", alerts: 9, students: 433 },
    ],
    heatmapCells: [
      { day: "Mon", hour: "08", value: 8 },
      { day: "Mon", hour: "10", value: 13 },
      { day: "Tue", hour: "08", value: 10 },
      { day: "Tue", hour: "10", value: 17 },
      { day: "Wed", hour: "08", value: 6 },
      { day: "Wed", hour: "10", value: 12 },
      { day: "Thu", hour: "08", value: 14 },
      { day: "Thu", hour: "10", value: 18 },
      { day: "Fri", hour: "08", value: 9 },
      { day: "Fri", hour: "10", value: 10 },
    ],
    teacherNotes: [],
  };
}

export async function fetchSettings(): Promise<{
  profile: { name: string; email: string; role: string };
  threshold: number;
  notifications: { email: boolean; sms: boolean; push: boolean; criticalOnly: boolean };
  cameras: CameraStatus[];
}> {
  const [settingsRes, meRes] = await Promise.all([
    apiClient.get("/settings"),
    apiClient.get("/auth/me"),
  ]);

  const settings = settingsRes.data;
  const me = meRes.data;

  return {
    profile: {
      name: me.full_name || me.username,
      email: me.email,
      role: me.role,
    },
    threshold: settings.ai_pipeline?.risk_thresholds?.high ?? 72,
    notifications: {
      email: settings.realtime_alerts ?? true,
      sms: false,
      push: settings.realtime_alerts ?? true,
      criticalOnly: false,
    },
    cameras: [],
  };
}

export async function saveSettings(payload: unknown) {
  await apiClient.post("/settings", payload);
  return payload;
}

function formatRelativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  return `${hours}h ago`;
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function severityToScore(severity: string): number {
  switch (severity?.toLowerCase()) {
    case "critical": return 85;
    case "high": return 70;
    case "medium": return 55;
    case "low": return 30;
    default: return 50;
  }
}