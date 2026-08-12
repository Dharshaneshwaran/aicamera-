"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Maximize2,
  Camera,
  Wifi,
  Server,
  Cpu,
  Monitor,
  ScanSearch,
  LoaderCircle,
} from "lucide-react";
import type { CameraStatus, FaceDetectionStats, DetectedPerson } from "@/types/safeguard";
import { useLiveDetection } from "@/hooks/use-live-detection";
import { PageShell } from "@/components/page-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FaceDetectionStatsCards } from "@/components/face-detection/face-detection-stats";
import { CameraControls } from "@/components/face-detection/camera-controls";
import { DetectedPersonsTable } from "@/components/face-detection/detected-persons-table";
import { RecentEvents } from "@/components/face-detection/recent-events";
import { EnterpriseStudentDrawer } from "@/components/face-detection/enterprise-student-drawer";
import { FaceQualityPanel, FaceRegistrationPanel, FaceTrackingPanel, RecognitionHistoryPanel } from "@/components/face-detection/face-enterprise-panels";

type LocateResult = {
  detail?: string;
  processing_time_seconds?: number;
  data?: {
    bounding_boxes?: Array<{
      label: string;
      confidence: number;
      coordinates: { x1: number; y1: number; x2: number; y2: number };
    }>;
    processing_time_seconds?: number;
    count?: number;
  };
};

export default function LiveMonitoringPage() {
  const { cameras, cameraId, setCameraId, activeCamera, fps, confidence } = useLiveDetection();
  const cameraOptions = useMemo(
    () => cameras.map((camera: CameraStatus) => ({ value: camera.id, label: `${camera.name} • ${camera.zone}` })),
    [cameras],
  );

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const requestInFlight = useRef(false);
  const [localStatus, setLocalStatus] = useState("Starting camera...");
  const [isStreaming, setIsStreaming] = useState(true);
  const [confidenceThreshold, setConfidenceThreshold] = useState(60);
  const [recognitionEnabled, setRecognitionEnabled] = useState(true);
  const [trackingEnabled, setTrackingEnabled] = useState(true);
  const [selectedPerson, setSelectedPerson] = useState<DetectedPerson | null>(null);
  const [faceCaptureCount, setFaceCaptureCount] = useState(0);
  const [uploadedFaceCount, setUploadedFaceCount] = useState(0);
  const [locatePrompt, setLocatePrompt] = useState("person");
  const [locateEnabled, setLocateEnabled] = useState(false);
  const [locateStatus, setLocateStatus] = useState("Ready");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [locateError, setLocateError] = useState("");
  const [processingTime, setProcessingTime] = useState(0);
  const [frameSize, setFrameSize] = useState({ width: 1, height: 1 });
  const [boxes, setBoxes] = useState<Array<{
    label: string;
    confidence: number;
    coordinates: { x1: number; y1: number; x2: number; y2: number };
  }>>([]);
  const backendStatus = typeof window !== "undefined" && navigator.onLine ? "Connected" : "Disconnected";

  useEffect(() => {
    let stream: MediaStream | null = null;
    let videoElement: HTMLVideoElement | null = null;
    let cancelled = false;

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setLocalStatus("Not supported");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
        if (cancelled || !videoRef.current) return;
        videoElement = videoRef.current;
        videoElement.srcObject = stream;
        await videoElement.play();
        setLocalStatus("Live");
      } catch {
        setLocalStatus("Permission denied");
      }
    }

    startCamera();
    return () => {
      cancelled = true;
      if (videoElement) videoElement.srcObject = null;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const locateCurrentFrame = useCallback(async () => {
    const video = videoRef.current;
    if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || requestInFlight.current) return;
    const prompt = locatePrompt.trim();
    if (!prompt) {
      setLocateError("Enter what you want LocateAnything to find.");
      return;
    }

    requestInFlight.current = true;
    setIsAnalyzing(true);
    setLocateStatus("Analyzing frame...");
    setLocateError("");
    try {
      const canvas = canvasRef.current ?? document.createElement("canvas");
      canvasRef.current = canvas;
      const maxDimension = 448;
      const scale = Math.min(1, maxDimension / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
      setFrameSize({ width: canvas.width, height: canvas.height });
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Could not capture camera frame")), "image/jpeg", 0.65),
      );
      const payload = new FormData();
      payload.append("file", blob, "camera-frame.jpg");
      payload.append("prompt", prompt);
      const response = await fetch("/api/locate", { method: "POST", body: payload });
      const responseText = await response.text();
      let result: LocateResult = {};
      try {
        result = responseText ? JSON.parse(responseText) : {};
      } catch {
        throw new Error(responseText.slice(0, 200) || "LocateAnything returned an invalid response");
      }
      if (!response.ok) {
        const detail = typeof result.detail === "string" ? result.detail : "LocateAnything request failed";
        throw new Error(detail);
      }
      setBoxes(result.data?.bounding_boxes ?? []);
      setProcessingTime(result.processing_time_seconds ?? result.data?.processing_time_seconds ?? 0);
      setLocateStatus(`Found ${result.data?.count ?? 0}`);
    } catch (error) {
      setLocateStatus("Unavailable");
      setLocateError(error instanceof Error ? error.message : "LocateAnything request failed");
    } finally {
      requestInFlight.current = false;
      setIsAnalyzing(false);
    }
  }, [locatePrompt]);

  useEffect(() => {
    if (!locateEnabled || !isStreaming || localStatus !== "Live") return;
    const initial = window.setTimeout(() => void locateCurrentFrame(), 0);
    const interval = window.setInterval(() => void locateCurrentFrame(), 3000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, [isStreaming, localStatus, locateCurrentFrame, locateEnabled]);

  const captureFace = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    canvas.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob); const link = document.createElement("a");
      link.href = url; link.download = "face-capture-" + Date.now() + ".jpg"; link.click(); URL.revokeObjectURL(url);
      setFaceCaptureCount(value => value + 1);
    }, "image/jpeg", .92);
  }, []);

  const trackingFaces = boxes.map((box, index) => ({ id: "TRK-" + String(index + 1).padStart(3, "0"), label: box.label, confidence: box.confidence }));

  const stats: FaceDetectionStats = {
    detectedFaces: boxes.length,
    recognizedStudents: 0,
    unknownPersons: 0,
    cameraFps: isStreaming ? fps : 0,
    recognitionAccuracy: isStreaming ? confidence : 0,
    backendStatus,
    aiModel: "LocateAnything-3B",
    dbStudentsCount: 0,
  };

  return (
    <PageShell
      eyebrow="Face Detection Module"
      title="Live Monitoring — Face Recognition"
      description="Real-time face detection, recognition, and tracking across all active cameras."
      actions={
        <div className="flex items-center gap-3">
          <Badge tone={localStatus === "Live" ? "success" : "warning"}>
            <Camera className="mr-1 h-3 w-3" />
            Camera {localStatus}
          </Badge>
          <Badge tone={backendStatus === "Connected" ? "success" : "danger"}>
            <Server className="mr-1 h-3 w-3" />
            Backend {backendStatus}
          </Badge>
          <Badge tone="info">
            <Wifi className="mr-1 h-3 w-3" />
            WebSocket Live
          </Badge>
          <Badge tone="default">
            <Cpu className="mr-1 h-3 w-3" />
            LocateAnything-3B
          </Badge>
          <Button type="button" variant="secondary" onClick={() => document.documentElement.requestFullscreen?.()}>
            <Maximize2 className="mr-2 h-4 w-4" />
            Full screen
          </Button>
        </div>
      }
    >
      <FaceDetectionStatsCards stats={stats} />
      <FaceQualityPanel processingSeconds={processingTime} analyzing={isAnalyzing} faceCount={boxes.length} />

      <div className="grid gap-4 xl:grid-cols-[1.65fr_0.95fr]">
        <div className="space-y-6">
          <Card className="overflow-hidden border-white/10">
            <CardHeader>
              <div>
                <CardTitle>Live Camera Feed</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">
                  {activeCamera?.name ?? "Local Camera"} • {activeCamera?.zone ?? "Face Recognition"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={isStreaming ? "success" : "warning"}>FPS {isStreaming ? fps : 0}</Badge>
                <Badge tone="info">{isStreaming ? confidence : 0}% accuracy</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black p-3">
                <div className="relative aspect-video overflow-hidden rounded-xl border border-white/10 bg-black">
                  <video ref={videoRef} className="h-full w-full object-cover" muted playsInline autoPlay />

                  {boxes.map((box, index) => {
                    const { x1, y1, x2, y2 } = box.coordinates;
                    return (
                      <div
                        key={`${box.label}-${index}`}
                        className="pointer-events-none absolute z-10 border-2 border-emerald-400 shadow-[0_0_14px_rgba(52,211,153,0.45)]"
                        style={{
                          left: `${(x1 / frameSize.width) * 100}%`,
                          top: `${(y1 / frameSize.height) * 100}%`,
                          width: `${((x2 - x1) / frameSize.width) * 100}%`,
                          height: `${((y2 - y1) / frameSize.height) * 100}%`,
                        }}
                      >
                        <span className="absolute -top-5 left-[-2px] whitespace-nowrap bg-emerald-400 px-1.5 py-0.5 text-[9px] font-bold uppercase leading-4 text-slate-950">
                          {box.label}
                        </span>
                      </div>
                    );
                  })}

                  <div className="absolute left-5 top-5 z-10 rounded-full border border-emerald-400/20 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300">
                    {localStatus}
                  </div>

                  {!isStreaming && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                      <div className="text-center">
                        <Camera className="mx-auto h-12 w-12 text-muted-foreground/40" />
                        <p className="mt-3 text-sm text-muted-foreground">Camera stopped</p>
                      </div>
                    </div>
                  )}

                  {isStreaming && localStatus === "Live" && boxes.length === 0 && !locateEnabled && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <Monitor className="mx-auto h-12 w-12 text-muted-foreground/20" />
                        <p className="mt-3 text-sm text-muted-foreground">Enter a prompt and start LocateAnything.</p>
                      </div>
                    </div>
                  )}

                  <div className="absolute bottom-3 left-3 right-3 z-10 grid gap-2 md:grid-cols-4">
                    {[
                      ["Located", `${boxes.length} active`],
                      ["Recognized", "0 students"],
                      ["Unknown", "0 persons"],
                      ["Status", recognitionEnabled ? "Recognition ON" : "Recognition OFF"],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="rounded-xl border border-white/10 bg-black/35 px-3 py-2.5 backdrop-blur"
                      >
                        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-400">{label}</p>
                        <p className="mt-1 text-sm font-medium text-white">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <RecognitionHistoryPanel />

          <DetectedPersonsTable
            persons={[]}
            onViewProfile={(p) => setSelectedPerson(p)}
            onTrack={() => {}}
            onExport={() => {}}
            onRegisterStudent={() => {}}
          />
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>LocateAnything Prompt</CardTitle>
                <p className="mt-1 text-sm text-muted-foreground">Describe any person or object to locate in the live camera.</p>
              </div>
              <Badge tone={locateError ? "danger" : locateEnabled ? "success" : "default"}>
                {locateStatus}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input
                value={locatePrompt}
                onChange={(event) => setLocatePrompt(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void locateCurrentFrame();
                }}
                placeholder="Example: person wearing a red shirt"
                className="h-11"
              />
              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  onClick={() => { if (locateEnabled) { setLocateEnabled(false); setLocateStatus("Ready"); return; } setLocateEnabled(true); void locateCurrentFrame(); }}
                  disabled={!locatePrompt.trim() || localStatus !== "Live"}
                >
                  {isAnalyzing ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <ScanSearch className="mr-2 h-4 w-4" />}
                  {locateEnabled ? "Stop AI" : "Start live AI"}
                </Button>
                <Button type="button" variant="secondary" onClick={() => void locateCurrentFrame()} disabled={localStatus !== "Live"}>
                  Analyze once
                </Button>
              </div>
              <p className={locateError ? "text-sm text-red-400" : "text-xs text-muted-foreground"}>
                {locateError || (processingTime ? `Last inference: ${processingTime.toFixed(2)} seconds` : "Runs every 3 seconds while live AI is enabled.")}
              </p>
            </CardContent>
          </Card>

          <CameraControls
            cameraId={cameraId}
            onCameraChange={setCameraId}
            cameras={cameraOptions}
            isStreaming={isStreaming}
            onStart={() => setIsStreaming(true)}
            onStop={() => setIsStreaming(false)}
            onRestart={() => {
              setIsStreaming(false);
              setTimeout(() => setIsStreaming(true), 500);
            }}
            onCapture={captureFace}
            onFullscreen={() => document.documentElement.requestFullscreen?.()}
            confidenceThreshold={confidenceThreshold}
            onConfidenceChange={setConfidenceThreshold}
            recognitionEnabled={recognitionEnabled}
            onRecognitionToggle={setRecognitionEnabled}
            trackingEnabled={trackingEnabled}
            onTrackingToggle={setTrackingEnabled}
          />

          <FaceTrackingPanel faces={trackingFaces} />
          <FaceRegistrationPanel captureCount={faceCaptureCount} uploadCount={uploadedFaceCount} onCapture={captureFace} onUpload={files => setUploadedFaceCount(value => value + files.length)} />
          <RecentEvents events={[]} />
        </div>
      </div>

      <EnterpriseStudentDrawer
        person={selectedPerson}
        onClose={() => setSelectedPerson(null)}
        onViewFullProfile={() => setSelectedPerson(null)}
      />
    </PageShell>
  );
}






