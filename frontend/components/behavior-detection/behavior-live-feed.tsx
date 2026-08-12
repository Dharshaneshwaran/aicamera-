"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Crosshair, PersonStanding } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { BehaviorPerson } from "@/types/behavior";

const joints = [[50, 18], [50, 29], [38, 38], [30, 52], [62, 38], [70, 52],
  [43, 57], [39, 76], [35, 94], [57, 57], [61, 76], [65, 94]];
const bones = [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5], [1, 6], [1, 9],
  [6, 7], [7, 8], [9, 10], [10, 11], [6, 9]];

export function BehaviorLiveFeed({ people }: { people: BehaviorPerson[] }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [streaming, setStreaming] = useState(true);
  const [status, setStatus] = useState("Starting camera");

  useEffect(() => {
    let stream: MediaStream | null = null;
    let video: HTMLVideoElement | null = null;
    let cancelled = false;
    navigator.mediaDevices?.getUserMedia({ video: true, audio: false }).then(async (value) => {
      stream = value;
      if (cancelled || !videoRef.current) return;
      video = videoRef.current;
      video.srcObject = value;
      await video.play();
      setStatus("Live");
    }).catch(() => setStatus("Camera unavailable"));
    return () => {
      cancelled = true;
      if (video) video.srcObject = null;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <div><CardTitle>Live Camera Feed</CardTitle><p className="mt-1 text-sm text-muted-foreground">YOLOv8 person tracking · MediaPipe pose adapter</p></div>
        <div className="flex gap-2"><Badge tone={status === "Live" ? "success" : "warning"}>{status}</Badge><Badge tone="info">{people.length} tracks</Badge></div>
      </CardHeader>
      <CardContent>
        <div className="relative aspect-video overflow-hidden rounded-3xl border border-white/10 bg-black">
          <video ref={videoRef} muted playsInline autoPlay className="h-full w-full object-cover" />
          {!streaming && <div className="absolute inset-0 grid place-items-center bg-black/75 text-muted-foreground"><Camera className="h-12 w-12" /></div>}
          {streaming && people.map((person) => (
            <div key={person.trackingId} className="absolute border-2 border-teal-400" style={{ left: `${person.box.left}%`, top: `${person.box.top}%`, width: `${person.box.width}%`, height: `${person.box.height}%` }}>
              <span className="absolute -top-7 left-[-2px] bg-teal-500 px-2 py-1 text-[10px] font-bold text-slate-950">{person.trackingId} · {person.behavior}</span>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
                {bones.map(([a, b]) => <line key={`${a}-${b}`} x1={joints[a][0]} y1={joints[a][1]} x2={joints[b][0]} y2={joints[b][1]} stroke="#f472b6" strokeWidth="1.5" />)}
                {joints.map(([x, y], index) => <circle key={index} cx={x} cy={y} r="2" fill="#f472b6" />)}
              </svg>
            </div>
          ))}
          <div className="absolute bottom-4 left-4 flex gap-2"><Badge tone="success"><Crosshair className="mr-1 h-3 w-3" />Person Detection</Badge><Badge tone="info"><PersonStanding className="mr-1 h-3 w-3" />Pose Overlay</Badge></div>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button type="button" onClick={() => setStreaming(true)} disabled={streaming}>Start behavior feed</Button>
          <Button type="button" variant="secondary" onClick={() => setStreaming(false)} disabled={!streaming}>Pause overlay</Button>
          <Badge tone="warning">AI adapter pending · preview overlay</Badge>
        </div>
      </CardContent>
    </Card>
  );
}
