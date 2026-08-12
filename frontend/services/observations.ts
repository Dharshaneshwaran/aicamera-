import { apiClient } from "@/services/api";
import type { AIObservation, ObservationList, ObservationModule, ObservationStatus } from "@/types/observation";

export async function fetchObservations(filters?: { status?: ObservationStatus; module?: ObservationModule }): Promise<ObservationList> {
  const response = await apiClient.get("/observations/", { params: filters });
  return response.data;
}

export async function reviewObservation(id: number, status: ObservationStatus, review_note: string): Promise<AIObservation> {
  const response = await apiClient.patch(`/observations/${id}/review`, { status, review_note });
  return response.data;
}

