"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import { Activity, Camera, Clock3, CloudUpload, Copy, Focus, Gauge, ImagePlus, Lightbulb, LoaderCircle, ScanFace, Trash2, UserRoundCheck, CircleHelp, UsersRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type TrackingFace = { id: string; label: string; confidence: number };

export function FaceQualityPanel({ processingSeconds, analyzing, faceCount }: { processingSeconds: number; analyzing: boolean; faceCount: number }) {
  const metrics = [
    ["Face Quality Score", faceCount ? "Awaiting face model" : "No face", Gauge],
    ["Blur Detection", "Not connected", Focus],
    ["Lighting Quality", "Not connected", Lightbulb],
    ["Face Alignment", "Not connected", ScanFace],
    ["Recognition Speed", analyzing ? "Processing" : processingSeconds ? `${processingSeconds.toFixed(2)}s` : "--", Clock3],
    ["Embedding Status", "Backend required", Activity],
    ["Recognition Confidence", "Not available", UserRoundCheck],
    ["Duplicate Detection", "Not connected", Copy],
  ] as const;
  return <Card><CardHeader><div><CardTitle>Face Recognition Quality</CardTitle><p className="mt-1 text-sm text-muted-foreground">Quality gates expose backend readiness without generating synthetic scores.</p></div><Badge tone={analyzing ? "warning" : "default"}>{analyzing ? <><LoaderCircle className="mr-1 h-3 w-3 animate-spin" />Analyzing</> : "Quality monitor"}</Badge></CardHeader><CardContent><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(([label, value, Icon], index) => <motion.div key={label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * .035 }} className="rounded-2xl border border-border bg-muted/25 p-4 transition hover:-translate-y-0.5 hover:border-teal-400/30"><div className="flex items-center justify-between"><Icon className="h-4 w-4 text-teal-400" /><span className="h-1.5 w-1.5 rounded-full bg-slate-500" /></div><p className="mt-4 text-[11px] uppercase tracking-[.14em] text-muted-foreground">{label}</p><p className="mt-2 font-semibold">{value}</p></motion.div>)}</div></CardContent></Card>;
}

export function FaceTrackingPanel({ faces }: { faces: TrackingFace[] }) {
  return <Card><CardHeader><div><CardTitle>Multiple Face Tracking</CardTitle><p className="mt-1 text-sm text-muted-foreground">Frame-level tracking identifiers for current LocateAnything results.</p></div><Badge tone={faces.length ? "success" : "default"}>{faces.length} active</Badge></CardHeader><CardContent>{faces.length ? <div className="grid gap-3 sm:grid-cols-2">{faces.map(face => <motion.div layout key={face.id} className="flex items-center justify-between rounded-2xl border border-emerald-400/20 bg-emerald-500/5 p-4"><div><p className="font-mono text-xs text-emerald-400">{face.id}</p><p className="mt-1 font-medium capitalize">{face.label}</p></div><Badge tone="success">{Math.round(face.confidence * 100)}%</Badge></motion.div>)}</div> : <EmptyState icon={UsersRound} title="No active tracking IDs" detail="Start live AI to populate frame-level detections." />}</CardContent></Card>;
}

export function FaceRegistrationPanel({ captureCount, uploadCount, onCapture, onUpload }: { captureCount: number; uploadCount: number; onCapture: () => void; onUpload: (files: FileList) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const progress = Math.min(100, (captureCount + uploadCount) * 20);
  return <Card><CardHeader><div><CardTitle>Face Registration</CardTitle><p className="mt-1 text-sm text-muted-foreground">Capture or upload five varied face views before backend enrollment.</p></div><Badge tone={progress === 100 ? "success" : "info"}>{progress}%</Badge></CardHeader><CardContent className="space-y-4"><div className="h-2 overflow-hidden rounded-full bg-muted"><motion.div animate={{ width: `${progress}%` }} className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-400" /></div><div className="grid grid-cols-2 gap-3"><Button type="button" onClick={onCapture}><Camera className="mr-2 h-4 w-4" />Capture Face</Button><Button type="button" variant="secondary" onClick={() => inputRef.current?.click()}><CloudUpload className="mr-2 h-4 w-4" />Upload Images</Button><input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={event => event.target.files && onUpload(event.target.files)} /></div><div className="grid grid-cols-2 gap-3 text-sm"><div className="rounded-xl bg-muted/30 p-3"><span className="text-muted-foreground">Face captures</span><p className="mt-1 text-xl font-semibold">{captureCount}</p></div><div className="rounded-xl bg-muted/30 p-3"><span className="text-muted-foreground">Uploaded images</span><p className="mt-1 text-xl font-semibold">{uploadCount}</p></div></div><div className="grid grid-cols-2 gap-3"><Button variant="secondary" disabled><ImagePlus className="mr-2 h-4 w-4" />Re-register Face</Button><Button variant="secondary" disabled><Trash2 className="mr-2 h-4 w-4" />Delete Face</Button></div><p className="text-xs text-muted-foreground">Re-register and delete activate after selecting an enrolled student and connecting the enrollment API.</p></CardContent></Card>;
}

export function RecognitionHistoryPanel() {
  return <Card><CardHeader><div><CardTitle>Recognition History</CardTitle><p className="mt-1 text-sm text-muted-foreground">Known, unknown, and duplicate results from the recognition backend.</p></div><div className="flex gap-2"><Badge tone="success"><UserRoundCheck className="mr-1 h-3 w-3" />Known 0</Badge><Badge tone="warning"><CircleHelp className="mr-1 h-3 w-3" />Unknown 0</Badge></div></CardHeader><CardContent><EmptyState icon={Clock3} title="No recognition history" detail="History will appear when face embeddings and recognition events are connected." /></CardContent></Card>;
}

function EmptyState({ icon: Icon, title, detail }: { icon: typeof UsersRound; title: string; detail: string }) {
  return <div className="grid min-h-36 place-items-center rounded-2xl border border-dashed border-border bg-muted/15 p-6 text-center"><div><Icon className="mx-auto h-7 w-7 text-muted-foreground/50" /><p className="mt-3 font-medium">{title}</p><p className="mt-1 text-sm text-muted-foreground">{detail}</p></div></div>;
}

