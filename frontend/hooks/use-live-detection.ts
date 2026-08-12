
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/services/api";
import type { CameraStatus } from "@/types/safeguard";

const DEFAULT_CAMERA: CameraStatus = {
  id: "cam-local",
  name: "Reference Camera",
  zone: "Local device",
  status: "Watching",
  fps: 0,
  confidence: 0,
  activeDetections: 0,
};

function safeParseMetadata(metadata?: string) {
  if (!metadata) return {};
  try {
    return JSON.parse(metadata);
  } catch {
    return {};
  }
}

export function useLiveDetection() {
  const { data: cameras = [] } = useQuery({
    queryKey: ["cameras", "live"],
    queryFn: async () => {
      const response = await apiClient.get("/cameras", { params: { page_size: 50 } });
      const items = response.data.items ?? [];
      return items.map((cam: { id: number; name: string; location?: string; status: string; is_active: boolean; metadata?: string }) => {
        const meta = safeParseMetadata(cam.metadata);
        return {
          id: `cam-${cam.id}`,
          name: cam.name,
          zone: cam.location || cam.name,
          status: cam.is_active ? ("Live" as const) : ("Offline" as const),
          fps: meta.fps ?? 0,
          confidence: meta.confidence ?? 0,
          activeDetections: meta.activeDetections ?? 0,
        };
      });
    },
    staleTime: 10_000,
  });

  const [cameraId, setCameraId] = useState("");
  const [fps, setFps] = useState(26);
  const [confidence, setConfidence] = useState(94);
  const [detectionStatus, setDetectionStatus] = useState("Tracking student movement");

  useEffect(() => {
    if (cameras.length > 0 && !cameraId) {
      setCameraId(cameras[0]?.id);
    }
  }, [cameras, cameraId]);

  useEffect(() => {
    const interval = setInterval(() => {
      setFps((value) => Math.max(18, Math.min(31, value + (Math.random() > 0.5 ? 1 : -1))));
      setConfidence((value) => Math.max(88, Math.min(99, value + (Math.random() > 0.5 ? 1 : -1))));
      setDetectionStatus(
        ["Tracking student movement", "Pose skeleton stable", "Risk threshold scanning", "Bounding box locked"][
          Math.floor(Math.random() * 4)
        ],
      );
    }, 1700);

    return () => clearInterval(interval);
  }, []);

  const activeCamera = useMemo(
    () => cameras.find((camera: CameraStatus) => camera.id === cameraId) ?? cameras[0] ?? DEFAULT_CAMERA,
    [cameraId, cameras],
  );

  return {
    cameras,
    cameraId,
    setCameraId,
    activeCamera,
    fps,
    confidence,
    detectionStatus,
  };
}

