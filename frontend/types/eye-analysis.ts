export type EyeStatus = "Normal" | "Eyes Closed" | "Rapid Blinking" | "Slow Blinking" |
  "Looking Away" | "Possible Fatigue" | "Abnormal Eye Movement";

export type EyeMetrics = {
  pupilDiameter: number;
  blinkRate: number;
  eyeClosureDuration: number;
  eyeMovement: string;
  eyeTracking: string;
  gazeDirection: string;
  eyeStability: number;
  pupilSymmetry: number;
  blinkConfidence: number;
  lightingQuality: number;
};

export type EyeAnalysisSnapshot = {
  student: string;
  camera: string;
  status: EyeStatus;
  confidence: number;
  timestamp: string;
  metrics: EyeMetrics;
};

export type EyeHistoryRecord = Pick<EyeAnalysisSnapshot, "student" | "camera" | "status" | "timestamp"> & {
  id: string;
  blinkRate: number;
  pupilSize: number;
};
