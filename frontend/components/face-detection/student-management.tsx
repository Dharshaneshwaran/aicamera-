"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Download,
  Upload,
  Pencil,
  Trash2,
  Search,
  Users,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AddStudentModal, type StudentFormData, type CapturePose } from "@/components/face-detection/add-student-modal";
import { getInitials } from "@/lib/utils";
import type { StudentEntry } from "@/types/safeguard";

const initialStudents: StudentEntry[] = [
  {
    id: "1", studentId: "STU-2024-001", fullName: "Meera Iyer", photo: "MR",
    department: "Computer Science", year: "3rd Year", class: "A", section: "A",
    rollNumber: "101", gender: "Female", dateOfBirth: "2003-05-12", phone: "+91-9876543210",
    email: "meera.iyer@college.edu", parentName: "Suresh Iyer", parentPhone: "+91-9876543211",
    parentEmail: "suresh@email.com", address: "123, MG Road, Bangalore", bloodGroup: "O+",
    emergencyContact: "+91-9876543212", accommodationType: "Day Scholar", notes: "",
    status: "Active", faceImages: [], registrationProgress: { front: true, left: true, right: true, up: true, down: true },
  },
  {
    id: "2", studentId: "STU-2024-002", fullName: "Rahul Sharma", photo: "RS",
    department: "Electronics", year: "2nd Year", class: "B", section: "B",
    rollNumber: "202", gender: "Male", dateOfBirth: "2004-08-23", phone: "+91-9876543213",
    email: "rahul.sharma@college.edu", parentName: "Vikram Sharma", parentPhone: "+91-9876543214",
    parentEmail: "vikram@email.com", address: "456, Lake View, Mumbai", bloodGroup: "B+",
    emergencyContact: "+91-9876543215", accommodationType: "Hosteller", notes: "",
    status: "Active", faceImages: [], registrationProgress: { front: true, left: true, right: false, up: true, down: true },
  },
];

export function StudentManagement() {
  const [students, setStudents] = useState<StudentEntry[]>(initialStudents);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [showAddModal, setShowAddModal] = useState(false);

  const departments = useMemo(() => {
    const deps = new Set(students.map((s) => s.department));
    return Array.from(deps);
  }, [students]);

  const filtered = useMemo(() => {
    return students.filter((s) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        s.studentId.toLowerCase().includes(q) ||
        s.fullName.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q) ||
        s.class.toLowerCase().includes(q) ||
        s.section.toLowerCase().includes(q);
      const matchesDept = deptFilter === "all" || s.department === deptFilter;
      return matchesSearch && matchesDept;
    });
  }, [students, search, deptFilter]);

  const handleAddStudent = (data: StudentFormData & { faceImages: string[]; registrationProgress: Record<CapturePose, boolean> }) => {
    const newStudent: StudentEntry = {
      id: String(Date.now()),
      studentId: data.studentId,
      fullName: data.fullName,
      photo: getInitials(data.fullName),
      department: data.department,
      year: data.academicYear,
      class: data.class,
      section: data.section,
      rollNumber: data.rollNumber,
      gender: data.gender,
      dateOfBirth: data.dateOfBirth,
      phone: data.phone,
      email: data.email,
      parentName: data.parentName,
      parentPhone: data.parentPhone,
      parentEmail: data.parentEmail,
      address: data.address,
      bloodGroup: data.bloodGroup,
      emergencyContact: data.emergencyContact,
      accommodationType: data.accommodationType,
      notes: data.notes,
      status: "Active",
      faceImages: data.faceImages,
      registrationProgress: data.registrationProgress,
    };
    setStudents((prev) => [...prev, newStudent]);
  };

  const handleDeleteStudent = (id: string) => {
    setStudents((prev) => prev.filter((s) => s.id !== id));
  };

  const existingIds = students.map((s) => s.studentId);

  return (
    <>
      <Card className="border-white/10">
        <CardHeader>
          <CardTitle>Student Management</CardTitle>
          <Users className="h-5 w-5 text-teal-300" />
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search students..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-64 pl-10"
                />
              </div>
              <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="w-40">
                <option value="all">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </Select>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary">
                <Upload className="mr-1.5 h-4 w-4" /> Import
              </Button>
              <Button size="sm" variant="secondary">
                <Download className="mr-1.5 h-4 w-4" /> Export
              </Button>
              <Button size="sm" onClick={() => setShowAddModal(true)}>
                <Plus className="mr-1.5 h-4 w-4" /> Add Student
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="px-3 py-3">Photo</th>
                  <th className="px-3 py-3">Student ID</th>
                  <th className="px-3 py-3">Name</th>
                  <th className="px-3 py-3">Department</th>
                  <th className="px-3 py-3">Year</th>
                  <th className="px-3 py-3">Section</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Faces</th>
                  <th className="px-3 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((student) => (
                  <motion.tr
                    key={student.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="group border-b border-white/5 transition hover:bg-white/5"
                  >
                    <td className="px-3 py-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-teal-500/20 to-blue-500/20 text-xs font-bold text-teal-300">
                        {getInitials(student.fullName)}
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs text-muted-foreground">{student.studentId}</td>
                    <td className="px-3 py-3 font-medium text-foreground">{student.fullName}</td>
                    <td className="px-3 py-3 text-muted-foreground">{student.department}</td>
                    <td className="px-3 py-3 text-muted-foreground">{student.year}</td>
                    <td className="px-3 py-3 text-muted-foreground">{student.section}</td>
                    <td className="px-3 py-3">
                      <Badge tone={student.status === "Active" ? "success" : "default"}>
                        {student.status}
                      </Badge>
                    </td>
                    <td className="px-3 py-3">
                      <span className="text-xs text-muted-foreground">
                        {Object.values(student.registrationProgress).filter(Boolean).length}/5
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1">
                        <Button size="sm" variant="ghost" title="Edit">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          title="Delete"
                          onClick={() => handleDeleteStudent(student.id)}
                        >
                          <Trash2 className="h-4 w-4 text-rose-400" />
                        </Button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-3 py-12 text-center text-sm text-muted-foreground">
                      No students found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{filtered.length} student{filtered.length !== 1 ? "s" : ""}</span>
          </div>
        </CardContent>
      </Card>

      <AddStudentModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSave={handleAddStudent}
        existingIds={existingIds}
      />
    </>
  );
}
