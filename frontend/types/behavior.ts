export type BehaviorName = "Normal" | "Running" | "Loitering" | "Falling" |
  "Aggressive Movement" | "Crowding" | "Sudden Collapse" | "Abnormal Walking";
export type RiskLevel = "Low" | "Medium" | "High" | "Critical";

export type BehaviorPerson = {
  trackingId: string;
  confidence: number;
  behavior: BehaviorName;
  riskLevel: RiskLevel;
  timestamp: string;
  camera: string;
  box: { left: number; top: number; width: number; height: number };
};

export type BehaviorMetric = {
  label: string;
  value: string;
  detail: string;
  tone: "success" | "info" | "warning" | "danger";
};

export type BehaviorEvent = Omit<BehaviorPerson, "box"> & { id: string; alert?: string };
