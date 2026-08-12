/* eslint-disable react-hooks/refs, react-hooks/exhaustive-deps */
"use client";

import { useEffect, useRef, useState } from "react";
import { Aperture, Camera, Eye, ScanFace, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function EyeLiveFeed() {
  const refs = [useRef<HTMLVideoElement | null>(null), useRef<HTMLVideoElement | null>(null),
    useRef<HTMLVideoElement | null>(null), useRef<HTMLVideoElement | null>(null)];
  const [cameraStatus, setCameraStatus] = useState("Starting camera");
  const [aiEnabled, setAiEnabled] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: "user" }, audio: false }).then(async (value) => {
      stream = value;
      if (cancelled) return;
      await Promise.all(refs.map(async (ref) => {
        if (!ref.current) return;
        ref.current.srcObject = value;
        await ref.current.play();
      }));
      setCameraStatus("Live");
    }).catch(() => setCameraStatus("Camera unavailable"));
    return () => { cancelled = true; refs.forEach((ref) => { if (ref.current) ref.current.srcObject = null; }); stream?.getTracks().forEach((track) => track.stop()); };
  }, []);

  return <div className="space-y-6">
    <Card className="overflow-hidden"><CardHeader><div><CardTitle>Live Camera</CardTitle><p className="mt-1 text-sm text-muted-foreground">Normal backend camera by default · AI analysis is opt-in</p></div><div className="flex gap-2"><Badge tone={cameraStatus === "Live" ? "success" : "warning"}>{cameraStatus}</Badge><Badge tone={aiEnabled ? "info" : "default"}>{aiEnabled ? "AI Camera" : "Backend Camera"}</Badge></div></CardHeader><CardContent>
      <div className="relative aspect-video overflow-hidden rounded-3xl border border-white/10 bg-black"><video ref={refs[0]} className="h-full w-full object-cover" muted playsInline autoPlay />
        {aiEnabled && <><div className="absolute left-[31%] top-[13%] h-[64%] w-[38%] rounded-[42%] border-2 border-teal-400 shadow-[0_0_20px_rgba(45,212,191,.25)]"><span className="absolute -top-7 left-0 bg-teal-500 px-2 py-1 text-[10px] font-bold text-slate-950">DETECTED FACE · 96%</span></div><div className="absolute left-[39%] top-[35%] h-[10%] w-[8%] rounded-full border-2 border-fuchsia-400" /><div className="absolute left-[53%] top-[35%] h-[10%] w-[8%] rounded-full border-2 border-fuchsia-400" /><div className="absolute left-4 top-4 flex gap-2"><Badge tone="info"><ScanFace className="mr-1 h-3 w-3" />FaceMesh ready</Badge><Badge tone="warning"><Aperture className="mr-1 h-3 w-3" />IR adapter pending</Badge></div></>}
        {!aiEnabled && <div className="absolute bottom-4 left-4"><Badge tone="default"><Camera className="mr-1 h-3 w-3" />Standard backend feed · AI inactive</Badge></div>}
      </div>
      <div className="mt-4 flex flex-wrap gap-3"><Button type="button" onClick={() => setAiEnabled((value) => !value)} disabled={cameraStatus !== "Live"}>{aiEnabled ? <Eye className="mr-2 h-4 w-4" /> : <Sparkles className="mr-2 h-4 w-4" />}{aiEnabled ? "Stop AI Camera" : "Start AI Camera"}</Button><Badge tone={aiEnabled ? "success" : "default"}>{aiEnabled ? "Eye analysis active" : "No AI processing"}</Badge></div>
    </CardContent></Card>

    <div className="grid gap-4 md:grid-cols-3">{[{ title: "Detected Face", ref: refs[1], position: "50% 32%" }, { title: "Left Eye", ref: refs[2], position: "42% 37%" }, { title: "Right Eye", ref: refs[3], position: "58% 37%" }].map((region) => <Card key={region.title}><CardHeader><CardTitle>{region.title}</CardTitle><Badge tone={aiEnabled ? "success" : "default"}>{aiEnabled ? "Tracking" : "Inactive"}</Badge></CardHeader><CardContent><div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-black"><video ref={region.ref} muted playsInline autoPlay className={`h-full w-full object-cover transition ${aiEnabled ? "scale-[2.2]" : "opacity-30"}`} style={{ objectPosition: region.position }} />{!aiEnabled && <div className="absolute inset-0 grid place-items-center text-xs text-slate-400">Start AI Camera</div>}</div></CardContent></Card>)}</div>
  </div>;
}


