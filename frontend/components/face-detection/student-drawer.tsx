"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, ExternalLink, Clock, AlertTriangle, CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/lib/utils";
import type { DetectedPerson } from "@/types/safeguard";

type StudentDrawerProps = {
  person: DetectedPerson | null;
  onClose: () => void;
  onViewFullProfile: (person: DetectedPerson) => void;
};

export function StudentDrawer({ person, onClose, onViewFullProfile }: StudentDrawerProps) {
  return (
    <AnimatePresence>
      {person && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 z-50 h-full w-full max-w-md border-l border-white/10 bg-[#0c0f16] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                <h3 className="text-lg font-semibold text-foreground">Student Details</h3>
                <button
                  onClick={onClose}
                  className="rounded-full border border-white/10 bg-white/5 p-2 text-muted-foreground transition hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-6 overflow-y-auto p-6">
                <div className="flex flex-col items-center gap-4">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-teal-500/30 to-blue-500/30 text-2xl font-bold text-teal-300">
                    {person.name === "Unknown" ? "?" : getInitials(person.name)}
                  </div>
                  <div className="text-center">
                    <h2 className="text-xl font-semibold text-foreground">
                      {person.name === "Unknown" ? "UNKNOWN PERSON" : person.name}
                    </h2>
                    <p className="text-sm text-muted-foreground">{person.studentId}</p>
                  </div>
                  <Badge
                    tone={
                      person.status === "Present"
                        ? "success"
                        : person.status === "Entered"
                          ? "info"
                          : person.status === "Exited"
                            ? "warning"
                            : "danger"
                    }
                  >
                    {person.status}
                  </Badge>
                </div>

                <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-5">
                  <DetailRow label="Department" value={person.department} />
                  <DetailRow label="Year" value={person.year} />
                  <DetailRow label="Section" value={person.section} />
                  <DetailRow label="Recognition Confidence" value={`${person.confidence}%`} />
                  <DetailRow label="Current Camera" value={person.camera} />
                  <DetailRow label="Detection Time" value={person.detectionTime} />
                </div>

                <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-5">
                  <h4 className="text-sm font-medium text-foreground">Today&apos;s Activity</h4>
                  <div className="flex items-center gap-3 text-sm">
                    <Clock className="h-4 w-4 text-teal-400" />
                    <span className="text-muted-foreground">Entry Time:</span>
                    <span className="text-foreground">08:45 AM</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <CheckCircle className="h-4 w-4 text-emerald-400" />
                    <span className="text-muted-foreground">Status:</span>
                    <Badge tone="success">Present</Badge>
                  </div>
                </div>

                <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-5">
                  <h4 className="text-sm font-medium text-foreground">Previous Alerts</h4>
                  <div className="flex items-center gap-3 text-sm">
                    <AlertTriangle className="h-4 w-4 text-amber-400" />
                    <span className="text-muted-foreground">No recent alerts</span>
                  </div>
                </div>

                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => onViewFullProfile(person)}
                >
                  <ExternalLink className="mr-2 h-4 w-4" />
                  View Complete Profile
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-foreground">{value || "—"}</span>
    </div>
  );
}
