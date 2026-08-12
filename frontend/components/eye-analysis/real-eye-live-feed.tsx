/* eslint-disable react-hooks/refs */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Eye, LoaderCircle, ScanFace, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Box = { x1: number; y1: number; x2: number; y2: number };
type Result = { detected: boolean; face: Box | null; eyes: Array<{ side: string; box: Box; pupil: { x: number; y: number; diameter_px: number } | null }>; confidence?: number; lighting_quality: number; frame?: { width: number; height: number }; orientation?: number | null; metrics?: { blink_rate: number; blink_count: number; eye_closure_duration: number; eyes_closed: boolean; eye_aspect_ratio: number; gaze_direction: string; movement_stability: number; pupil_symmetry: number; pupil_diameter_px: number; session_seconds: number; status: string } | null };

export function RealEyeLiveFeed() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const captureRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const faceRef = useRef<HTMLCanvasElement>(null);
  const leftRef = useRef<HTMLCanvasElement>(null);
  const rightRef = useRef<HTMLCanvasElement>(null);
  const busyRef = useRef(false);
  const [cameraStatus, setCameraStatus] = useState("Starting camera");
  const [aiEnabled, setAiEnabled] = useState(false);
  const [analysisStatus, setAnalysisStatus] = useState("AI inactive");
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }).then(async value => {
      stream = value;
      if (cancelled || !videoRef.current) return;
      videoRef.current.srcObject = value;
      await videoRef.current.play();
      setCameraStatus("Live");
    }).catch(() => setCameraStatus("Camera unavailable"));
    return () => { cancelled = true; stream?.getTracks().forEach(track => track.stop()); };
  }, []);

  const clearCanvases = useCallback(() => {
    [overlayRef, faceRef, leftRef, rightRef].forEach(ref => {
      const canvas = ref.current;
      canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    });
  }, []);

  const render = useCallback((data: Result) => {
    const video = videoRef.current;
    const overlay = overlayRef.current;
    if (!video || !overlay) return;
    overlay.width = video.videoWidth; overlay.height = video.videoHeight;
    const ctx = overlay.getContext("2d"); if (!ctx) return;
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    ctx.strokeStyle = "#34d399"; ctx.lineWidth = Math.max(3, overlay.width / 300); ctx.font = "bold 18px sans-serif";
    const scaleX = video.videoWidth / (data.frame?.width ?? video.videoWidth); const scaleY = video.videoHeight / (data.frame?.height ?? video.videoHeight); const map = (box: Box): Box => ({ x1: box.x1 * scaleX, y1: box.y1 * scaleY, x2: box.x2 * scaleX, y2: box.y2 * scaleY }); const drawBox = (source: Box, label: string) => { const box = map(source); ctx.strokeRect(box.x1, box.y1, box.x2 - box.x1, box.y2 - box.y1); const width = ctx.measureText(label).width + 12; ctx.fillStyle = "#34d399"; ctx.fillRect(box.x1, Math.max(0, box.y1 - 25), width, 25); ctx.fillStyle = "#052e2b"; ctx.fillText(label, box.x1 + 6, Math.max(18, box.y1 - 6)); };
    if (data.face) drawBox(data.face, `FACE ${Math.round((data.confidence ?? 0) * 100)}%`);
    data.eyes.forEach(eye => { drawBox(eye.box, eye.side.toUpperCase()); if (eye.pupil) { ctx.beginPath(); ctx.arc(eye.pupil.x * scaleX, eye.pupil.y * scaleY, Math.max(3, eye.pupil.diameter_px * scaleX / 2), 0, Math.PI * 2); ctx.stroke(); } });
    const crop = (target: HTMLCanvasElement | null, source?: Box) => { if (!target || !source) return; const box = map(source); target.width = 480; target.height = 270; target.getContext("2d")?.drawImage(video, box.x1, box.y1, box.x2 - box.x1, box.y2 - box.y1, 0, 0, 480, 270); };
    crop(faceRef.current, data.face ?? undefined); crop(leftRef.current, data.eyes[0]?.box); crop(rightRef.current, data.eyes[1]?.box);
  }, []);

  const analyze = useCallback(async () => {
    const video = videoRef.current; const canvas = captureRef.current;
    if (!video || !canvas || busyRef.current || video.readyState < 2) return;
    busyRef.current = true; setAnalysisStatus("Analyzing real frame");
    try {
      const scale = Math.min(1, 640 / video.videoWidth); canvas.width = Math.round(video.videoWidth * scale); canvas.height = Math.round(video.videoHeight * scale);
      canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("Frame capture failed")), "image/jpeg", .78));
      const body = new FormData(); body.append("file", blob, "eye-frame.jpg");
      const response = await fetch("/api/eye-analysis", { method: "POST", body });
      const data = await response.json(); if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Eye backend unavailable");
      setResult(data); render(data); setAnalysisStatus(data.detected ? `${data.eyes.length} eyes detected` : "No face detected");
    } catch (error) { setAnalysisStatus(error instanceof Error ? error.message : "Analysis failed"); clearCanvases(); setResult(null); }
    finally { busyRef.current = false; }
  }, [clearCanvases, render]);

  useEffect(() => {
    if (!aiEnabled) return;
    const initial = window.setTimeout(() => void analyze(), 0); const timer = window.setInterval(() => void analyze(), 800); return () => { window.clearTimeout(initial); window.clearInterval(timer); };
  }, [aiEnabled, analyze, clearCanvases]);

  const tracking = aiEnabled && Boolean(result?.detected);
  return <div className="space-y-6">
    <Card className="overflow-hidden"><CardHeader><div><CardTitle>Live Camera</CardTitle><p className="mt-1 text-sm text-muted-foreground">MediaPipe FaceMesh analysis runs only while AI Camera is enabled</p></div><div className="flex gap-2"><Badge tone={cameraStatus === "Live" ? "success" : "warning"}>{cameraStatus}</Badge><Badge tone={tracking ? "success" : aiEnabled ? "warning" : "default"}>{analysisStatus}</Badge></div></CardHeader><CardContent>
      <div className="relative aspect-video overflow-hidden rounded-3xl border border-white/10 bg-black"><video ref={videoRef} className="h-full w-full object-cover" muted playsInline autoPlay /><canvas ref={overlayRef} className="pointer-events-none absolute inset-0 h-full w-full object-cover" />{!aiEnabled && <div className="absolute bottom-4 left-4"><Badge tone="default"><Camera className="mr-1 h-3 w-3" />Standard camera · no AI requests</Badge></div>}</div>
      <canvas ref={captureRef} className="hidden" /><div className="mt-4 flex flex-wrap gap-3"><Button type="button" onClick={() => { if (aiEnabled) { setAiEnabled(false); clearCanvases(); setResult(null); setAnalysisStatus("AI inactive"); } else { setAiEnabled(true); } }} disabled={cameraStatus !== "Live"}>{aiEnabled ? <Eye className="mr-2 h-4 w-4" /> : <Sparkles className="mr-2 h-4 w-4" />}{aiEnabled ? "Stop AI Camera" : "Start AI Camera"}</Button>{aiEnabled && busyRef.current && <LoaderCircle className="h-5 w-5 animate-spin text-teal-400" />}<Badge tone={tracking ? "success" : "default"}>{tracking ? "Real detection active" : aiEnabled ? "Searching for face and eyes" : "No AI processing"}</Badge></div>
    </CardContent></Card>
    <div className="grid gap-4 md:grid-cols-3"><Region title="Detected Face" canvasRef={faceRef} active={tracking} /><Region title="Left Eye" canvasRef={leftRef} active={Boolean(result?.eyes[0])} /><Region title="Right Eye" canvasRef={rightRef} active={Boolean(result?.eyes[1])} /></div>
    <Card><CardHeader><div><CardTitle>Live FaceMesh Measurements</CardTitle><p className="mt-1 text-sm text-muted-foreground">Temporal values reset when the backend restarts and improve after 20–60 seconds.</p></div><Badge tone={result?.metrics ? "success" : "default"}>{result?.metrics?.status ?? "Waiting"}</Badge></CardHeader><CardContent><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{[["Blink rate", result?.metrics ? result.metrics.blink_rate + "/min" : "--"], ["Blink count", result?.metrics?.blink_count ?? "--"], ["Closure", result?.metrics ? result.metrics.eye_closure_duration + "s" : "--"], ["Eye aspect ratio", result?.metrics?.eye_aspect_ratio ?? "--"], ["Gaze", result?.metrics?.gaze_direction ?? "--"], ["Pupil diameter", result?.metrics ? result.metrics.pupil_diameter_px + " px" : "--"], ["Pupil symmetry", result?.metrics ? result.metrics.pupil_symmetry + "%" : "--"], ["Movement stability", result?.metrics ? result.metrics.movement_stability + "%" : "--"], ["Lighting", result ? result.lighting_quality + "%" : "--"], ["Session", result?.metrics ? result.metrics.session_seconds + "s" : "--"]].map(([label, value]) => <div key={label} className="rounded-2xl border border-border bg-muted/30 p-4"><p className="text-[11px] uppercase tracking-[.14em] text-muted-foreground">{label}</p><p className="mt-2 text-lg font-semibold">{value}</p></div>)}</div></CardContent></Card>
  </div>;
}

function Region({ title, canvasRef, active }: { title: string; canvasRef: React.RefObject<HTMLCanvasElement | null>; active: boolean }) {
  return <Card><CardHeader><CardTitle>{title}</CardTitle><Badge tone={active ? "success" : "default"}>{active ? "Detected" : "Not detected"}</Badge></CardHeader><CardContent><div className="relative aspect-video overflow-hidden rounded-2xl bg-black"><canvas ref={canvasRef} className="h-full w-full object-cover" />{!active && <div className="absolute inset-0 grid place-items-center text-xs text-slate-400"><ScanFace className="mr-2 inline h-4 w-4" />Waiting for real detection</div>}</div></CardContent></Card>;
}





