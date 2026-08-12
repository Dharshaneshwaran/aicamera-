/* eslint-disable react-hooks/refs */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, LoaderCircle, Play, Square } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Point = { x: number; y: number; visibility: number };
type Metrics = {
  walking_speed: number;
  body_sway: number;
  balance_score: number;
  step_length: number;
  arm_swing: number;
  movement_stability: number;
  fall_detected: boolean;
  running_detected: boolean;
  posture: string;
  pose_detected?: boolean;
};
type Person = {
  tracking_id: string;
  confidence: number;
  behavior: string;
  risk_level: string;
  box: { x1: number; y1: number; x2: number; y2: number };
  landmarks: Point[];
  metrics: Metrics;
};
type Result = {
  detected: boolean;
  people: Person[];
  frame: { width: number; height: number };
  mode: string;
};

const LINKS = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24],
  [23, 24], [23, 25], [25, 27], [24, 26], [26, 28], [27, 29], [28, 30],
];

function riskTone(risk: string) {
  const normalized = risk.toLowerCase();
  if (normalized === "critical" || normalized === "high") return "danger" as const;
  if (normalized === "medium") return "warning" as const;
  return "success" as const;
}

function PersonMeasurementCard({ person }: { person: Person }) {
  const { metrics } = person;
  const measurements = metrics.pose_detected === false ? [
    ["Pose status", "Pose landmarks unavailable"],
  ] : [
    ["Walking speed", `${metrics.walking_speed} body-heights/s`],
    ["Body sway", `${metrics.body_sway}%`],
    ["Balance score", `${metrics.balance_score}%`],
    ["Step length", `${metrics.step_length} body-height`],
    ["Arm swing", `${metrics.arm_swing} body-height`],
    ["Movement stability", `${metrics.movement_stability}%`],
    ["Fall detection", metrics.fall_detected ? "Detected" : "Clear"],
    ["Posture", metrics.posture],
  ];

  return (
    <Card className="h-full">
      <CardHeader>
        <div>
          <CardTitle>{person.tracking_id}</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            {Math.round(person.confidence * 100)}% confidence · {person.behavior}
          </p>
        </div>
        <Badge tone={riskTone(person.risk_level)}>{person.risk_level} risk</Badge>
      </CardHeader>
      <CardContent>
        <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
          {measurements.map(([label, value]) => (
            <div key={label}>
              <p className="text-[11px] uppercase tracking-[.14em] text-muted-foreground">{label}</p>
              <p className="mt-1 text-sm font-semibold">{value}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function RealBehaviorMonitor() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const captureRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const busy = useRef(false);
  const [camera, setCamera] = useState("Starting camera");
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState("AI inactive");
  const [result, setResult] = useState<Result | null>(null);
  const people = result?.people ?? [];

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    navigator.mediaDevices?.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    }).then(async (value) => {
      stream = value;
      if (cancelled || !videoRef.current) return;
      videoRef.current.srcObject = value;
      await videoRef.current.play();
      setCamera("Live");
    }).catch(() => setCamera("Camera unavailable"));

    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const clear = useCallback(() => {
    const canvas = overlayRef.current;
    canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const draw = useCallback((data: Result) => {
    const video = videoRef.current;
    const canvas = overlayRef.current;
    if (!video || !canvas || !data.frame.width || !data.frame.height) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) return;

    context.clearRect(0, 0, canvas.width, canvas.height);
    const scaleX = canvas.width / data.frame.width;
    const scaleY = canvas.height / data.frame.height;

    data.people.forEach((person) => {
      const color = person.metrics.fall_detected ? "#fb7185" : "#34d399";
      const box = person.box;
      const x = box.x1 * scaleX;
      const y = box.y1 * scaleY;
      const width = (box.x2 - box.x1) * scaleX;
      const height = (box.y2 - box.y1) * scaleY;

      context.strokeStyle = color;
      context.lineWidth = 4;
      context.strokeRect(x, y, width, height);
      context.fillStyle = color;
      context.fillRect(x, Math.max(0, y - 28), 180, 28);
      context.fillStyle = "#052e2b";
      context.font = "bold 16px sans-serif";
      context.fillText(`${person.tracking_id} · ${person.behavior}`, x + 6, Math.max(19, y - 8));

      context.strokeStyle = "#22d3ee";
      context.lineWidth = 3;
      LINKS.forEach(([start, end]) => {
        const from = person.landmarks[start];
        const to = person.landmarks[end];
        if (!from || !to || from.visibility < 0.45 || to.visibility < 0.45) return;
        context.beginPath();
        context.moveTo(from.x * scaleX, from.y * scaleY);
        context.lineTo(to.x * scaleX, to.y * scaleY);
        context.stroke();
      });

      person.landmarks.forEach((point) => {
        if (point.visibility < 0.45) return;
        context.beginPath();
        context.fillStyle = "#f8fafc";
        context.arc(point.x * scaleX, point.y * scaleY, 3, 0, Math.PI * 2);
        context.fill();
      });
    });
  }, []);

  const analyze = useCallback(async () => {
    const video = videoRef.current;
    const canvas = captureRef.current;
    if (!video || !canvas || busy.current || video.readyState < 2) return;

    busy.current = true;
    setStatus("Analyzing pose");
    try {
      const scale = Math.min(1, 640 / video.videoWidth);
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(
        (value) => value ? resolve(value) : reject(new Error("Capture failed")),
        "image/jpeg",
        0.78,
      ));
      const body = new FormData();
      body.append("file", blob, "behavior-frame.jpg");
      const response = await fetch("/api/behavior-analysis", { method: "POST", body });
      const data = await response.json() as Result & { detail?: string };
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Backend unavailable");

      setResult(data);
      draw(data);
      const count = data.people?.length ?? 0;
      setStatus(data.detected && count > 0 ? `${count} ${count === 1 ? "person" : "people"} detected` : "No person detected");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Analysis failed");
      setResult(null);
      clear();
    } finally {
      busy.current = false;
    }
  }, [clear, draw]);

  useEffect(() => {
    if (!enabled) return;
    const initial = setTimeout(() => void analyze(), 0);
    const timer = setInterval(() => void analyze(), 500);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [enabled, analyze]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Live Behaviour Camera</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">Pose processing runs only when AI Camera is enabled.</p>
          </div>
          <div className="flex gap-2">
            <Badge tone={camera === "Live" ? "success" : "warning"}>{camera}</Badge>
            <Badge tone={people.length ? "success" : enabled ? "warning" : "default"}>{status}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="relative aspect-video overflow-hidden rounded-xl bg-black">
            <video ref={videoRef} className="h-full w-full object-cover" muted playsInline autoPlay />
            <canvas ref={overlayRef} className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
            {!enabled && <div className="absolute bottom-4 left-4"><Badge tone="default"><Camera className="mr-1 h-3 w-3" />Camera only · AI inactive</Badge></div>}
          </div>
          <canvas ref={captureRef} className="hidden" />
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button onClick={() => {
              if (enabled) {
                setEnabled(false);
                setResult(null);
                setStatus("AI inactive");
                clear();
              } else {
                setEnabled(true);
              }
            }} disabled={camera !== "Live"}>
              {enabled ? <Square className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
              {enabled ? "Stop AI Camera" : "Start AI Camera"}
            </Button>
            {busy.current && <LoaderCircle className="h-5 w-5 animate-spin" />}
            <Badge tone="info">{people.length} {people.length === 1 ? "track" : "tracks"}</Badge>
            {result?.mode && <Badge tone="default">{result.mode}</Badge>}
          </div>
        </CardContent>
      </Card>

      <section aria-labelledby="detected-people-heading">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 id="detected-people-heading" className="text-lg font-semibold">Detected people</h2>
            <p className="text-sm text-muted-foreground">Each visible track has its own overlay, tracking ID, and measurements.</p>
          </div>
          <Badge tone={people.length ? "success" : "default"}>{people.length} {people.length === 1 ? "person" : "people"}</Badge>
        </div>
        {people.length > 0 ? (
          <div className="grid gap-4 xl:grid-cols-2">
            {people.map((person) => <PersonMeasurementCard key={person.tracking_id} person={person} />)}
          </div>
        ) : (
          <Card><CardContent className="py-8 text-sm text-muted-foreground">Start AI Camera to detect people in the live frame.</CardContent></Card>
        )}
      </section>

      <Card>
        <CardHeader><CardTitle>Measurement Validity</CardTitle><Badge tone="warning">Heuristic</Badge></CardHeader>
        <CardContent><p className="text-sm text-muted-foreground">Values are normalized image measurements, not metres or clinical measurements. Crowd density, aggression, loitering, historical charts, and identity association remain unavailable until their models and event storage are connected.</p></CardContent>
      </Card>
    </div>
  );
}
