"use client";

import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import type { FaceDetectionStats } from "@/types/safeguard";

const statCards = [
  { key: "detectedFaces", label: "Detected Faces", icon: "ðŸ‘¤" },
  { key: "recognizedStudents", label: "Recognized Students", icon: "âœ…" },
  { key: "unknownPersons", label: "Unknown Persons", icon: "â“" },
  { key: "cameraFps", label: "Camera FPS", icon: "ðŸ“·" },
  { key: "recognitionAccuracy", label: "Recognition Accuracy", icon: "ðŸŽ¯" },
  { key: "backendStatus", label: "Backend Status", icon: "âš¡" },
  { key: "aiModel", label: "AI Model", icon: "ðŸ§ " },
  { key: "dbStudentsCount", label: "Database Students", icon: "ðŸ“š" },
];

export function FaceDetectionStatsCards({ stats }: { stats: FaceDetectionStats }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {statCards.map((card, i) => (
        <motion.div
          key={card.key}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
        >
          <Card className="overflow-hidden border-white/10 bg-gradient-to-br from-white/5 to-transparent">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">{card.label}</p>
                  <p className="mt-1.5 text-[28px] leading-8 font-semibold text-foreground">
                    {stats[card.key as keyof FaceDetectionStats] ?? "â€”"}
                    {card.key === "recognitionAccuracy" ? "%" : ""}
                  </p>
                </div>
                <span className="text-base">{card.icon}</span>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}

