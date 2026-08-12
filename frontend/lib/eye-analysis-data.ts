import type { EyeAnalysisSnapshot, EyeHistoryRecord } from "@/types/eye-analysis";

export const eyeSnapshot: EyeAnalysisSnapshot = {
  student: "Unidentified subject", camera: "Reference Camera", status: "Normal", confidence: 0.96,
  timestamp: "10:44:32", metrics: { pupilDiameter: 3.4, blinkRate: 17, eyeClosureDuration: 0.18,
    eyeMovement: "Smooth", eyeTracking: "Locked", gazeDirection: "Center", eyeStability: 93,
    pupilSymmetry: 96, blinkConfidence: 95, lightingQuality: 88 },
};

export const blinkTrend = [
  { label: "10:00", value: 14 }, { label: "10:10", value: 16 }, { label: "10:20", value: 15 },
  { label: "10:30", value: 19 }, { label: "10:40", value: 17 }, { label: "Now", value: 17 },
];
export const pupilTrend = [
  { label: "10:00", left: 3.2, right: 3.3 }, { label: "10:10", left: 3.4, right: 3.4 },
  { label: "10:20", left: 3.5, right: 3.4 }, { label: "10:30", left: 3.3, right: 3.4 },
  { label: "10:40", left: 3.4, right: 3.4 }, { label: "Now", left: 3.4, right: 3.5 },
];
export const movementTimeline = [
  { label: "10:00", horizontal: 2, vertical: 1 }, { label: "10:10", horizontal: 5, vertical: 2 },
  { label: "10:20", horizontal: 3, vertical: 4 }, { label: "10:30", horizontal: 7, vertical: 3 },
  { label: "10:40", horizontal: 4, vertical: 2 }, { label: "Now", horizontal: 3, vertical: 2 },
];
export const eyeHistory: EyeHistoryRecord[] = [
  { id: "EA-301", student: "Aarav Mehta", camera: "North Gate", blinkRate: 17, pupilSize: 3.4, status: "Normal", timestamp: "10:44:32" },
  { id: "EA-300", student: "Sara Iyer", camera: "Block C", blinkRate: 29, pupilSize: 3.1, status: "Rapid Blinking", timestamp: "10:37:14" },
  { id: "EA-299", student: "Unknown Face", camera: "Hostel Lobby", blinkRate: 9, pupilSize: 3.8, status: "Looking Away", timestamp: "10:29:51" },
  { id: "EA-298", student: "Kabir Khan", camera: "Library Hall", blinkRate: 12, pupilSize: 3.3, status: "Possible Fatigue", timestamp: "10:18:09" },
  { id: "EA-297", student: "Nila Joshi", camera: "Cafeteria", blinkRate: 16, pupilSize: 3.5, status: "Normal", timestamp: "10:04:27" },
];
