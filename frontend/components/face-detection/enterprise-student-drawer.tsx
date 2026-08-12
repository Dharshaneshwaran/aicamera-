"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Clock3, ExternalLink, GraduationCap, History, Phone, RefreshCcw, Trash2, UserRound, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/lib/utils";
import type { DetectedPerson } from "@/types/safeguard";

export function EnterpriseStudentDrawer({ person, onClose, onViewFullProfile }: { person: DetectedPerson | null; onClose: () => void; onViewFullProfile: (person: DetectedPerson) => void }) {
  return <AnimatePresence>{person && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm" onClick={onClose}><motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 32, stiffness: 320 }} className="fixed right-0 top-0 h-full w-full max-w-lg overflow-hidden border-l border-border bg-background shadow-xl" onClick={event => event.stopPropagation()}><div className="flex h-full flex-col"><header className="flex items-center justify-between border-b border-border px-4 py-3"><div><p className="text-[11px] font-medium uppercase tracking-[.14em] text-muted-foreground">Student Profile</p><h3 className="mt-0.5 text-[16px] font-semibold leading-6">Recognition details</h3></div><Button size="sm" variant="ghost" onClick={onClose}><X className="h-4 w-4" /></Button></header><div className="flex-1 space-y-4 overflow-y-auto p-4">
    <section className="flex items-center gap-3 rounded-xl border border-border bg-muted/20 p-3">{person.photo ? <Image src={person.photo} alt={person.name} width={64} height={64} unoptimized className="h-16 w-16 rounded-lg object-cover" /> : <div className="grid h-16 w-16 place-items-center rounded-lg bg-blue-500/15 text-lg font-bold text-blue-500">{person.name === "Unknown" ? "?" : getInitials(person.name)}</div>}<div className="min-w-0"><h2 className="truncate text-lg font-semibold leading-6">{person.name}</h2><p className="mt-0.5 font-mono text-[11px] text-muted-foreground">{person.studentId || "No student ID"}</p><div className="mt-2 flex flex-wrap gap-1.5"><Badge tone={person.name === "Unknown" ? "warning" : "success"}>{person.status}</Badge><Badge tone="info">{person.confidence}% confidence</Badge></div></div></section>
    <Section title="Academic information" icon={GraduationCap}><Row label="Class / Year" value={person.year} /><Row label="Section" value={person.section} /><Row label="Department" value={person.department} /><Row label="Attendance" value="Not connected" /></Section>
    <Section title="Parent information" icon={Phone}><Row label="Parent / Guardian" value="Not connected" /><Row label="Contact" value="Not connected" /></Section>
    <Section title="Recognition history" icon={History}><Row label="Current camera" value={person.camera} /><Row label="Last recognized" value={person.detectionTime} /><Row label="Tracking ID" value={person.id} /><div className="mt-2 rounded-lg border border-dashed border-border p-3 text-center text-xs text-muted-foreground">No previous recognition records returned by backend.</div></Section>
    <Section title="Previous alerts" icon={AlertTriangle}><div className="flex items-center gap-2 text-[13px] text-muted-foreground"><Clock3 className="h-4 w-4" />No alert records returned by backend.</div></Section>
    <div className="grid grid-cols-2 gap-2"><Button variant="secondary" disabled><RefreshCcw className="mr-1.5 h-3.5 w-3.5" />Re-register</Button><Button variant="secondary" disabled><Trash2 className="mr-1.5 h-3.5 w-3.5" />Delete Face</Button></div><Button className="w-full" onClick={() => onViewFullProfile(person)}><ExternalLink className="mr-1.5 h-3.5 w-3.5" />View Complete Profile</Button>
  </div></div></motion.aside></motion.div>}</AnimatePresence>;
}

function Section({ title, icon: Icon, children }: { title: string; icon: typeof UserRound; children: React.ReactNode }) {
  return <section className="rounded-xl border border-border bg-muted/15 p-4"><h4 className="mb-3 flex items-center gap-2 text-[13px] font-semibold"><Icon className="h-4 w-4 text-blue-500" />{title}</h4><div className="space-y-2.5">{children}</div></section>;
}

function Row({ label, value }: { label: string; value: string }) {
  return <div className="flex items-center justify-between gap-3 text-[13px]"><span className="text-muted-foreground">{label}</span><span className="text-right font-medium">{value || "â€”"}</span></div>;
}
