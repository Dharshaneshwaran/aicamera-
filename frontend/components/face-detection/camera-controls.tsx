"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Camera,
  Video,
  StopCircle,
  RotateCcw,
  Image,
  Film,
  Maximize2,
  Sliders,
  ToggleLeft,
  ToggleRight,
  Crosshair,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

type CameraControlsProps = {
  cameraId: string;
  onCameraChange: (id: string) => void;
  cameras: { value: string; label: string }[];
  isStreaming: boolean;
  onStart: () => void;
  onStop: () => void;
  onRestart: () => void;
  onCapture: () => void;
  onFullscreen: () => void;
  confidenceThreshold: number;
  onConfidenceChange: (v: number) => void;
  recognitionEnabled: boolean;
  onRecognitionToggle: (v: boolean) => void;
  trackingEnabled: boolean;
  onTrackingToggle: (v: boolean) => void;
};

export function CameraControls({
  cameraId,
  onCameraChange,
  cameras,
  isStreaming,
  onStart,
  onStop,
  onRestart,
  onCapture,
  onFullscreen,
  confidenceThreshold,
  onConfidenceChange,
  recognitionEnabled,
  onRecognitionToggle,
  trackingEnabled,
  onTrackingToggle,
}: CameraControlsProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  return (
    <Card className="border-white/10">
      <CardHeader>
        <CardTitle>Camera Controls</CardTitle>
        <Camera className="h-5 w-5 text-teal-300" />
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Camera Selection</label>
          <Select value={cameraId} onChange={(e) => onCameraChange(e.target.value)}>
            {cameras.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <Button size="sm" variant={isStreaming ? "default" : "secondary"} onClick={onStart} disabled={isStreaming}>
            <Video className="mr-1.5 h-4 w-4" /> Start
          </Button>
          <Button size="sm" variant="secondary" onClick={onStop} disabled={!isStreaming}>
            <StopCircle className="mr-1.5 h-4 w-4" /> Stop
          </Button>
          <Button size="sm" variant="secondary" onClick={onRestart}>
            <RotateCcw className="mr-1.5 h-4 w-4" /> Restart
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button size="sm" variant="secondary" onClick={onCapture}>
            <Image className="mr-1.5 h-4 w-4" /> Capture
          </Button>
          <Button size="sm" variant="secondary" onClick={onFullscreen}>
            <Maximize2 className="mr-1.5 h-4 w-4" /> Fullscreen
          </Button>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Confidence Threshold: {confidenceThreshold}%
          </label>
          <input
            type="range"
            min={0}
            max={100}
            value={confidenceThreshold}
            onChange={(e) => onConfidenceChange(Number(e.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-teal-500"
          />
        </div>

        <div className="space-y-3">
          <label className="flex items-center justify-between">
            <span className="text-sm text-foreground">Recognition</span>
            <Switch checked={recognitionEnabled} onCheckedChange={onRecognitionToggle} />
          </label>
          <label className="flex items-center justify-between">
            <span className="text-sm text-foreground">Tracking</span>
            <Switch checked={trackingEnabled} onCheckedChange={onTrackingToggle} />
          </label>
        </div>

        <Button size="sm" variant="ghost" className="w-full" onClick={() => setShowAdvanced(!showAdvanced)}>
          <Sliders className="mr-2 h-4 w-4" />
          {showAdvanced ? "Hide" : "Show"} Advanced
        </Button>

        {showAdvanced && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4"
          >
            <p className="text-xs text-muted-foreground">Advanced settings will be available in a future update.</p>
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}
