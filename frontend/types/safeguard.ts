export type RiskLevel = "low" | "medium" | "high" | "critical";

export type NavigationItem = {
  label: string;
  href: string;
  icon: string;
};

export type DashboardMetric = {
  label: string;
  value: string;
  change: string;
  trend: "up" | "down";
  icon: string;
};

export type RecentActivity = {
  id: string;
  title: string;
  detail: string;
  time: string;
  tone: "success" | "warning" | "danger" | "info";
};

export type CameraStatus = {
  id: string;
  name: string;
  zone: string;
  status: "Live" | "Watching" | "Offline";
  fps: number;
  confidence: number;
  activeDetections: number;
};

export type AlertRecord = {
  id: string;
  studentId: string;
  camera: string;
  time: string;
  riskScore: number;
  status: "Open" | "Investigating" | "Resolved";
  type: string;
};

export type StudentRecord = {
  id: string;
  name: string;
  department: string;
  year: string;
  attendance: number;
  riskScore: number;
  lastAlert: string;
  photo: string;
};

export type TeacherNote = {
  id: string;
  author: string;
  date: string;
  note: string;
};

export type StudentProfile = StudentRecord & {
  email: string;
  phone: string;
  parentName: string;
  parentPhone: string;
  attendanceHistory: Array<{ label: string; value: number }>;
  alertHistory: Array<{ date: string; count: number }>;
  aiReports: Array<{ label: string; score: number }>;
  teacherNotes: TeacherNote[];
};

export type AnalyticsPoint = {
  label: string;
  alerts: number;
  resolved: number;
  critical: number;
};

export type HeatmapCell = {
  day: string;
  hour: string;
  value: number;
};

export type DepartmentMetric = {
  department: string;
  alerts: number;
  students: number;
};

export type ThemePreference = "dark" | "light";

export type LoginFormValues = {
  email: string;
  password: string;
  rememberMe: boolean;
};

export type DetectedFace = {
  id: string;
  bbox: { x: number; y: number; width: number; height: number };
  name: string | null;
  studentId: string | null;
  confidence: number;
  trackingId: string;
  isKnown: boolean;
  department?: string;
  year?: string;
  section?: string;
};

export type FaceDetectionStats = {
  detectedFaces: number;
  recognizedStudents: number;
  unknownPersons: number;
  cameraFps: number;
  recognitionAccuracy: number;
  backendStatus: string;
  aiModel: string;
  dbStudentsCount: number;
};

export type DetectedPerson = {
  id: string;
  photo: string;
  studentId: string;
  name: string;
  department: string;
  year: string;
  section: string;
  confidence: number;
  camera: string;
  status: "Present" | "Entered" | "Exited" | "Unknown";
  detectionTime: string;
};

export type RecentEvent = {
  id: string;
  type: "entered" | "exited" | "unknown" | "recognized" | "failed" | "camera_start" | "camera_stop";
  message: string;
  timestamp: string;
};

export type StudentEntry = {
  id: string;
  studentId: string;
  fullName: string;
  photo: string;
  department: string;
  year: string;
  class: string;
  section: string;
  rollNumber: string;
  gender: string;
  dateOfBirth: string;
  phone: string;
  email: string;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  address: string;
  bloodGroup: string;
  emergencyContact: string;
  accommodationType: "Hosteller" | "Day Scholar";
  notes: string;
  status: "Active" | "Inactive";
  faceImages: string[];
  registrationProgress: { front: boolean; left: boolean; right: boolean; up: boolean; down: boolean };
};


