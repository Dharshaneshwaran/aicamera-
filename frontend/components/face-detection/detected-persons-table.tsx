"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Eye, MapPin, Download, Search, UserPlus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { getInitials } from "@/lib/utils";
import type { DetectedPerson } from "@/types/safeguard";

type DetectedPersonsTableProps = {
  persons: DetectedPerson[];
  onViewProfile: (person: DetectedPerson) => void;
  onTrack: (person: DetectedPerson) => void;
  onExport: (person: DetectedPerson) => void;
  onRegisterStudent: () => void;
};

export function DetectedPersonsTable({
  persons,
  onViewProfile,
  onTrack,
  onExport,
  onRegisterStudent,
}: DetectedPersonsTableProps) {
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const departments = useMemo(() => {
    const deps = new Set(persons.map((p) => p.department));
    return Array.from(deps);
  }, [persons]);

  const filtered = useMemo(() => {
    return persons.filter((p) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.studentId.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q);
      const matchesDept = deptFilter === "all" || p.department === deptFilter;
      const matchesStatus = statusFilter === "all" || p.status === statusFilter;
      return matchesSearch && matchesDept && matchesStatus;
    });
  }, [persons, search, deptFilter, statusFilter]);

  return (
    <Card className="border-white/10">
      <CardHeader>
        <CardTitle>Detected Persons</CardTitle>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={onRegisterStudent}>
            <UserPlus className="mr-1.5 h-4 w-4" /> Register
          </Button>
          <Button size="sm" variant="secondary">
            <Download className="mr-1.5 h-4 w-4" /> Export
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name, ID, department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="w-40">
            <option value="all">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </Select>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-36">
            <option value="all">All Status</option>
            <option value="Present">Present</option>
            <option value="Entered">Entered</option>
            <option value="Exited">Exited</option>
            <option value="Unknown">Unknown</option>
          </Select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-0 text-[13px]">
            <thead>
              <tr className="text-left text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                <th className="px-3 py-2.5">Student</th>
                <th className="px-3 py-2.5">ID</th>
                <th className="px-3 py-2.5">Name</th>
                <th className="px-3 py-2.5">Department</th>
                <th className="px-3 py-2.5">Year</th>
                <th className="px-3 py-2.5">Section</th>
                <th className="px-3 py-2.5">Confidence</th>
                <th className="px-3 py-2.5">Camera</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Time</th>
                <th className="px-3 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((person, i) => (
                <motion.tr
                  key={person.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="group border-b border-white/5 transition hover:bg-white/5"
                >
                  <td className="px-3 py-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-teal-500/20 to-blue-500/20 text-xs font-bold text-teal-300">
                      {person.name === "Unknown" ? "?" : getInitials(person.name)}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{person.studentId}</td>
                  <td className="px-3 py-2.5 font-medium text-foreground">
                    {person.name === "Unknown" ? (
                      <span className="text-rose-400">UNKNOWN PERSON</span>
                    ) : (
                      person.name
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-muted-foreground">{person.department}</td>
                  <td className="px-3 py-2.5 text-muted-foreground">{person.year}</td>
                  <td className="px-3 py-2.5 text-muted-foreground">{person.section}</td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        person.confidence >= 80
                          ? "bg-emerald-500/15 text-emerald-300"
                          : person.confidence >= 50
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-rose-500/15 text-rose-300"
                      }`}
                    >
                      {person.confidence}%
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{person.camera}</td>
                  <td className="px-3 py-2.5">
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
                  </td>
                  <td className="px-3 py-2.5 text-xs text-muted-foreground">{person.detectionTime}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1">
                      <Button size="sm" variant="ghost" onClick={() => onViewProfile(person)} title="View Profile">
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => onTrack(person)} title="Track">
                        <MapPin className="h-4 w-4" />
                      </Button>
                      {person.name === "Unknown" && (
                        <Button size="sm" variant="ghost" onClick={onRegisterStudent} title="Register Student">
                          <UserPlus className="h-4 w-4 text-rose-400" />
                        </Button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={11} className="px-3 py-12 text-center text-[13px] text-muted-foreground">
                    No persons detected
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{filtered.length} person{filtered.length !== 1 ? "s" : ""} detected</span>
          <Button size="sm" variant="ghost">
            <Download className="mr-1.5 h-4 w-4" /> Export All
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

