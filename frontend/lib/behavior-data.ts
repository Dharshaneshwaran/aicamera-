import type { BehaviorEvent, BehaviorMetric, BehaviorPerson } from "@/types/behavior";

export const behaviorMetrics: BehaviorMetric[] = [
  { label: "Walking Speed", value: "1.18 m/s", detail: "Within normal range", tone: "success" },
  { label: "Body Sway", value: "3.2°", detail: "Low lateral sway", tone: "info" },
  { label: "Balance Score", value: "92%", detail: "Stable posture", tone: "success" },
  { label: "Step Length", value: "0.71 m", detail: "Even stride", tone: "info" },
  { label: "Arm Swing", value: "18.4°", detail: "Symmetric movement", tone: "success" },
  { label: "Movement Stability", value: "89%", detail: "Consistent motion", tone: "success" },
  { label: "Fall Detection", value: "0.8%", detail: "Low probability", tone: "success" },
  { label: "Sitting Time", value: "18 min", detail: "Current session", tone: "info" },
  { label: "Standing Time", value: "11 min", detail: "Current session", tone: "info" },
  { label: "Running Detection", value: "12%", detail: "No running detected", tone: "success" },
  { label: "Crowd Density", value: "0.21", detail: "Low occupancy", tone: "success" },
];

export const behaviorPeople: BehaviorPerson[] = [
  { trackingId: "TRK-1042", confidence: 0.96, behavior: "Normal", riskLevel: "Low",
    timestamp: "10:42:18", camera: "Reference Camera", box: { left: 24, top: 17, width: 27, height: 72 } },
  { trackingId: "TRK-1047", confidence: 0.91, behavior: "Abnormal Walking", riskLevel: "Medium",
    timestamp: "10:42:16", camera: "Reference Camera", box: { left: 61, top: 24, width: 23, height: 64 } },
];

export const behaviorEvents: BehaviorEvent[] = [
  { id: "BE-2048", trackingId: "TRK-1047", confidence: 0.91, behavior: "Abnormal Walking",
    riskLevel: "Medium", timestamp: "10:42:16", camera: "Reference Camera", alert: "Possible abnormal behaviour" },
  { id: "BE-2047", trackingId: "TRK-1039", confidence: 0.97, behavior: "Falling",
    riskLevel: "Critical", timestamp: "10:31:04", camera: "Block C Corridor", alert: "Fall detected" },
  { id: "BE-2046", trackingId: "TRK-1028", confidence: 0.89, behavior: "Aggressive Movement",
    riskLevel: "High", timestamp: "10:18:51", camera: "Hostel Lobby", alert: "Aggressive movement detected" },
  { id: "BE-2045", trackingId: "TRK-1014", confidence: 0.94, behavior: "Running",
    riskLevel: "Medium", timestamp: "09:58:22", camera: "North Gate" },
  { id: "BE-2044", trackingId: "TRK-1003", confidence: 0.92, behavior: "Crowding",
    riskLevel: "High", timestamp: "09:41:09", camera: "Cafeteria", alert: "Crowding threshold exceeded" },
];

export const dailyBehavior = [
  { label: "08:00", normal: 18, risk: 2 }, { label: "10:00", normal: 27, risk: 5 },
  { label: "12:00", normal: 31, risk: 4 }, { label: "14:00", normal: 25, risk: 7 },
  { label: "16:00", normal: 21, risk: 3 },
];
export const weeklyBehavior = [
  { label: "Mon", normal: 82, risk: 11 }, { label: "Tue", normal: 91, risk: 8 },
  { label: "Wed", normal: 76, risk: 14 }, { label: "Thu", normal: 88, risk: 9 },
  { label: "Fri", normal: 95, risk: 12 }, { label: "Sat", normal: 54, risk: 5 },
  { label: "Sun", normal: 41, risk: 4 },
];
export const behaviorDistribution = [
  { name: "Normal", value: 61 }, { name: "Running", value: 12 }, { name: "Loitering", value: 10 },
  { name: "Abnormal Walking", value: 8 }, { name: "Crowding", value: 5 }, { name: "Other", value: 4 },
];
export const riskDistribution = [
  { name: "Low", value: 64 }, { name: "Medium", value: 21 },
  { name: "High", value: 11 }, { name: "Critical", value: 4 },
];
export const cameraBehavior = [
  { camera: "North Gate", events: 38, risk: 4 }, { camera: "Block C", events: 31, risk: 8 },
  { camera: "Hostel Lobby", events: 24, risk: 6 }, { camera: "Cafeteria", events: 19, risk: 5 },
];
