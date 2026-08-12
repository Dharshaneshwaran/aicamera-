import { apiClient } from "@/services/api";
import type { EyeAnalysisSnapshot, EyeHistoryRecord } from "@/types/eye-analysis";

export type EyeAnalysisDashboard = {
  current: EyeAnalysisSnapshot | null;
  history: EyeHistoryRecord[];
};

export async function fetchEyeAnalysisDashboard(cameraId?: string): Promise<EyeAnalysisDashboard> {
  const response = await apiClient.get("/eye-analysis/dashboard", { params: { camera_id: cameraId } });
  return response.data;
}
