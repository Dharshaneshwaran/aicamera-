export type ObservationModule = "face_detection" | "behavior_detection" | "eye_analysis" | "thermal_monitoring" | "environmental_sensor" | "system";
export type ObservationStatus = "pending_review" | "verified_observation" | "dismissed" | "needs_context" | "escalated_for_support";
export type ObservationSeverity = "information" | "attention" | "urgent";

export type AIObservation = {
  id: number; module: ObservationModule; observation_type: string; summary: string; reason: string;
  confidence: number; severity: ObservationSeverity; camera_id: number; camera_name: string | null;
  student_id: number | null; student_name: string | null; evidence_url: string | null;
  evidence_metadata: string | null; status: ObservationStatus; review_note: string | null;
  reviewed_by_id: number | null; reviewer_name: string | null; reviewed_at: string | null;
  observed_at: string; created_at: string;
};

export type ObservationList = { items: AIObservation[]; total: number; page: number; page_size: number; pending_count: number };

