import type {
  AlertRecord,
  AnalyticsPoint,
  CameraStatus,
  DashboardMetric,
  DepartmentMetric,
  HeatmapCell,
  NavigationItem,
  RecentActivity,
  StudentProfile,
  StudentRecord,
} from "@/types/safeguard";

export const navItems: NavigationItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "layout-dashboard" },
  { label: "Live Monitoring", href: "/live-monitoring", icon: "scan-eye" },
  { label: "Observation Review", href: "/observations", icon: "shield-check" },
  { label: "Behavior Pilot", href: "/behavior-monitoring", icon: "activity" },
  { label: "Eye Pilot", href: "/eye-monitoring", icon: "eye" },
  { label: "Alerts", href: "/alerts", icon: "bell-ring" },
  { label: "Students", href: "/students", icon: "users" },
  { label: "Analytics", href: "/analytics", icon: "chart-column" },
  { label: "Settings", href: "/settings", icon: "settings-2" },
];

export const dashboardMetrics: DashboardMetric[] = [
  { label: "Total Students", value: "2,482", change: "+12.4%", trend: "up", icon: "users" },
  { label: "Active Cameras", value: "38", change: "+3", trend: "up", icon: "cctv" },
  { label: "Alerts today", value: "17", change: "-8%", trend: "down", icon: "triangle-alert" },
  { label: "Active Monitoring", value: "94%", change: "+2.1%", trend: "up", icon: "activity" },
];

export const recentActivities: RecentActivity[] = [
  {
    id: "act-1",
    title: "Escalated alert in Block C",
    detail: "AI flagged a crowding event near the chemistry lab corridor.",
    time: "2 min ago",
    tone: "danger",
  },
  {
    id: "act-2",
    title: "Teacher note added",
    detail: "Counselor reviewed attendance trend for student ST-2094.",
    time: "14 min ago",
    tone: "info",
  },
  {
    id: "act-3",
    title: "Camera 12 returned online",
    detail: "North gate feed stabilized after a brief network interruption.",
    time: "31 min ago",
    tone: "success",
  },
  {
    id: "act-4",
    title: "Risk score updated",
    detail: "Dormitory night patrol group dropped below intervention threshold.",
    time: "45 min ago",
    tone: "warning",
  },
];

export const cameraStatuses: CameraStatus[] = [
  { id: "cam-01", name: "North Gate", zone: "Entrance", status: "Live", fps: 29, confidence: 97, activeDetections: 2 },
  { id: "cam-02", name: "Block C Corridor", zone: "Academic Wing", status: "Watching", fps: 24, confidence: 95, activeDetections: 4 },
  { id: "cam-03", name: "Hostel Lobby", zone: "Residential", status: "Live", fps: 30, confidence: 98, activeDetections: 1 },
  { id: "cam-04", name: "Sports Complex", zone: "Outdoor", status: "Offline", fps: 0, confidence: 0, activeDetections: 0 },
];

export const alertRecords: AlertRecord[] = [
  { id: "AL-1001", studentId: "ST-2088", camera: "Block C Corridor", time: "08:41 AM", riskScore: 86, status: "Investigating", type: "Loitering" },
  { id: "AL-1002", studentId: "ST-1963", camera: "North Gate", time: "09:03 AM", riskScore: 73, status: "Open", type: "Unauthorized Exit" },
  { id: "AL-1003", studentId: "ST-2201", camera: "Hostel Lobby", time: "09:24 AM", riskScore: 91, status: "Open", type: "Aggressive Motion" },
  { id: "AL-1004", studentId: "ST-1890", camera: "Library Hall", time: "10:05 AM", riskScore: 61, status: "Resolved", type: "Crowding" },
  { id: "AL-1005", studentId: "ST-2112", camera: "Cafeteria", time: "10:47 AM", riskScore: 68, status: "Investigating", type: "Fast Movement" },
  { id: "AL-1006", studentId: "ST-2044", camera: "Sports Complex", time: "11:12 AM", riskScore: 79, status: "Open", type: "Late Night Presence" },
];

export const students: StudentRecord[] = [
  { id: "ST-2088", name: "Aarav Mehta", department: "Computer Science", year: "3rd Year", attendance: 94, riskScore: 26, lastAlert: "No recent alert", photo: "AM" },
  { id: "ST-1963", name: "Sara Iyer", department: "Electronics", year: "2nd Year", attendance: 89, riskScore: 48, lastAlert: "09:03 AM", photo: "SI" },
  { id: "ST-2201", name: "Kabir Khan", department: "Mechanical", year: "4th Year", attendance: 91, riskScore: 72, lastAlert: "09:24 AM", photo: "KK" },
  { id: "ST-1890", name: "Nila Joshi", department: "Design", year: "1st Year", attendance: 97, riskScore: 18, lastAlert: "No recent alert", photo: "NJ" },
  { id: "ST-2112", name: "Rohan Das", department: "Civil", year: "3rd Year", attendance: 84, riskScore: 61, lastAlert: "10:47 AM", photo: "RD" },
  { id: "ST-2044", name: "Ananya Rao", department: "Data Science", year: "2nd Year", attendance: 88, riskScore: 55, lastAlert: "11:12 AM", photo: "AR" },
];

export const studentProfiles: Record<string, StudentProfile> = {
  "ST-2088": {
    ...students[0],
    email: "aarav.mehta@university.edu",
    phone: "+91 98765 12345",
    parentName: "Rajesh Mehta",
    parentPhone: "+91 98765 54321",
    attendanceHistory: [
      { label: "Mon", value: 96 },
      { label: "Tue", value: 94 },
      { label: "Wed", value: 98 },
      { label: "Thu", value: 95 },
      { label: "Fri", value: 92 },
      { label: "Sat", value: 97 },
    ],
    alertHistory: [
      { date: "Jul 03", count: 1 },
      { date: "Jul 05", count: 0 },
      { date: "Jul 06", count: 2 },
      { date: "Jul 07", count: 0 },
      { date: "Jul 08", count: 1 },
    ],
    aiReports: [
      { label: "Mood Drift", score: 23 },
      { label: "Attendance Risk", score: 18 },
      { label: "Location Stability", score: 11 },
    ],
    teacherNotes: [
      { id: "note-1", author: "Prof. Kavya", date: "Jul 08", note: "Responding well to intervention; keep a close watch near exam weeks." },
      { id: "note-2", author: "Counselor Team", date: "Jul 06", note: "Parent was informed about the attendance dip and travel schedule." },
    ],
  },
  "ST-2201": {
    ...students[2],
    email: "kabir.khan@university.edu",
    phone: "+91 98765 22113",
    parentName: "Farah Khan",
    parentPhone: "+91 98765 33112",
    attendanceHistory: [
      { label: "Mon", value: 88 },
      { label: "Tue", value: 91 },
      { label: "Wed", value: 84 },
      { label: "Thu", value: 86 },
      { label: "Fri", value: 90 },
      { label: "Sat", value: 89 },
    ],
    alertHistory: [
      { date: "Jul 03", count: 2 },
      { date: "Jul 05", count: 1 },
      { date: "Jul 06", count: 2 },
      { date: "Jul 07", count: 1 },
      { date: "Jul 08", count: 3 },
    ],
    aiReports: [
      { label: "Aggression", score: 72 },
      { label: "Group Proximity", score: 58 },
      { label: "Fatigue", score: 41 },
    ],
    teacherNotes: [
      { id: "note-1", author: "HOD", date: "Jul 08", note: "Schedule one-on-one check-in after the project review." },
      { id: "note-2", author: "Mentor", date: "Jul 07", note: "Camera review confirmed repeated late exits after 8 PM." },
    ],
  },
};

export const alertTimeline: AnalyticsPoint[] = [
  { label: "Mon", alerts: 22, resolved: 18, critical: 5 },
  { label: "Tue", alerts: 27, resolved: 21, critical: 7 },
  { label: "Wed", alerts: 18, resolved: 16, critical: 3 },
  { label: "Thu", alerts: 31, resolved: 25, critical: 9 },
  { label: "Fri", alerts: 24, resolved: 20, critical: 6 },
  { label: "Sat", alerts: 17, resolved: 14, critical: 4 },
  { label: "Sun", alerts: 11, resolved: 10, critical: 2 },
];

export const riskDistribution = [
  { name: "Low", value: 54 },
  { name: "Medium", value: 27 },
  { name: "High", value: 14 },
  { name: "Critical", value: 5 },
];

export const departmentStats: DepartmentMetric[] = [
  { department: "Computer Science", alerts: 18, students: 622 },
  { department: "Electronics", alerts: 12, students: 514 },
  { department: "Mechanical", alerts: 9, students: 433 },
  { department: "Design", alerts: 6, students: 318 },
  { department: "Civil", alerts: 11, students: 395 },
  { department: "Data Science", alerts: 8, students: 200 },
];

export const heatmapCells: HeatmapCell[] = [
  { day: "Mon", hour: "08", value: 8 },
  { day: "Mon", hour: "10", value: 13 },
  { day: "Mon", hour: "12", value: 7 },
  { day: "Tue", hour: "08", value: 10 },
  { day: "Tue", hour: "10", value: 17 },
  { day: "Tue", hour: "12", value: 9 },
  { day: "Wed", hour: "08", value: 6 },
  { day: "Wed", hour: "10", value: 12 },
  { day: "Wed", hour: "12", value: 15 },
  { day: "Thu", hour: "08", value: 14 },
  { day: "Thu", hour: "10", value: 18 },
  { day: "Thu", hour: "12", value: 16 },
  { day: "Fri", hour: "08", value: 9 },
  { day: "Fri", hour: "10", value: 10 },
  { day: "Fri", hour: "12", value: 11 },
  { day: "Sat", hour: "08", value: 5 },
  { day: "Sat", hour: "10", value: 7 },
  { day: "Sat", hour: "12", value: 4 },
];

export const teacherNotesPreview = studentProfiles["ST-2088"].teacherNotes;



