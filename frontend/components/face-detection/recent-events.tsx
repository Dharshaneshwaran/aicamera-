"use client";

import { motion } from "framer-motion";
import {
  LogIn,
  LogOut,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Video,
  VideoOff,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { RecentEvent } from "@/types/safeguard";

const eventConfig: Record<
  string,
  { icon: React.ElementType; color: string; bg: string }
> = {
  entered: { icon: LogIn, color: "text-emerald-400", bg: "bg-emerald-500/10" },
  exited: { icon: LogOut, color: "text-amber-400", bg: "bg-amber-500/10" },
  unknown: {
    icon: AlertTriangle,
    color: "text-rose-400",
    bg: "bg-rose-500/10",
  },
  recognized: {
    icon: CheckCircle,
    color: "text-teal-400",
    bg: "bg-teal-500/10",
  },
  failed: { icon: XCircle, color: "text-red-400", bg: "bg-red-500/10" },
  camera_start: { icon: Video, color: "text-blue-400", bg: "bg-blue-500/10" },
  camera_stop: { icon: VideoOff, color: "text-gray-400", bg: "bg-gray-500/10" },
};

export function RecentEvents({ events }: { events: RecentEvent[] }) {
  return (
    <Card className="border-white/10">
      <CardHeader>
        <CardTitle>Recent Events</CardTitle>
        <span className="text-xs text-muted-foreground">{events.length} events</span>
      </CardHeader>
      <CardContent className="max-h-80 space-y-1 overflow-y-auto">
        {events.map((event, i) => {
          const config = eventConfig[event.type] ?? eventConfig.unknown;
          const Icon = config.icon;
          return (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.02 }}
              className="flex items-center gap-3 rounded-2xl px-3 py-2.5 transition hover:bg-white/5"
            >
              <div className={`flex h-8 w-8 items-center justify-center rounded-full ${config.bg}`}>
                <Icon className={`h-4 w-4 ${config.color}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm text-foreground">{event.message}</p>
                <p className="text-xs text-muted-foreground">{event.timestamp}</p>
              </div>
            </motion.div>
          );
        })}
        {events.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">No recent events</p>
        )}
      </CardContent>
    </Card>
  );
}
