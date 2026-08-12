"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera,
  Upload,
  CheckCircle,
  AlertTriangle,
  User,
  Save,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { getInitials } from "@/lib/utils";

export type CapturePose = "front" | "left" | "right" | "up" | "down";
const poseLabels: Record<CapturePose, string> = {
  front: "Front Face",
  left: "Left Side",
  right: "Right Side",
  up: "Slight Up",
  down: "Slight Down",
};

export type StudentFormData = {
  studentId: string;
  fullName: string;
  department: string;
  academicYear: string;
  class: string;
  section: string;
  rollNumber: string;
  gender: string;
  dateOfBirth: string;
  phone: string;
  email: string;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  address: string;
  bloodGroup: string;
  emergencyContact: string;
  accommodationType: "Hosteller" | "Day Scholar";
  notes: string;
  status: "Active" | "Inactive";
};

type AddStudentModalProps = {
  open: boolean;
  onClose: () => void;
  onSave: (data: StudentFormData & { faceImages: string[]; registrationProgress: Record<CapturePose, boolean> }) => void;
  existingIds: string[];
};

export function AddStudentModal({ open, onClose, onSave, existingIds }: AddStudentModalProps) {
  const [form, setForm] = useState<StudentFormData>({
    studentId: "", fullName: "", department: "", academicYear: "", class: "", section: "",
    rollNumber: "", gender: "", dateOfBirth: "", phone: "", email: "", parentName: "",
    parentPhone: "", parentEmail: "", address: "", bloodGroup: "", emergencyContact: "",
    accommodationType: "Day Scholar", notes: "", status: "Active",
  });

  const [faceImages, setFaceImages] = useState<string[]>([]);
  const [capturePose, setCapturePose] = useState<CapturePose>("front");
  const [registrationProgress, setRegistrationProgress] = useState<Record<CapturePose, boolean>>({
    front: false, left: false, right: false, up: false, down: false,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof StudentFormData | "faces", string>>>({});
  const [faceQuality, setFaceQuality] = useState<"good" | "fair" | "poor" | null>(null);
  const [lightingStatus, setLightingStatus] = useState<"good" | "fair" | "poor" | null>(null);
  const [blurDetected, setBlurDetected] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!open) {
      stopWebcam();
      return;
    }
  }, [open]);

  const stopWebcam = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const startWebcam = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      stopWebcam();
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {}
  }, [stopWebcam]);

  const captureImage = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    setFaceImages((prev) => [...prev, dataUrl]);
    setRegistrationProgress((prev) => ({ ...prev, [capturePose]: true }));
    setFaceQuality("good");
    setLightingStatus("good");
    setBlurDetected(false);
    const poses: CapturePose[] = ["front", "left", "right", "up", "down"];
    const currentIdx = poses.indexOf(capturePose);
    if (currentIdx < poses.length - 1) setCapturePose(poses[currentIdx + 1]);
  }, [capturePose]);

  const uploadImage = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target?.result as string;
        if (dataUrl) {
          setFaceImages((prev) => [...prev, dataUrl]);
          setRegistrationProgress((prev) => ({ ...prev, [capturePose]: true }));
          setFaceQuality("good");
          setLightingStatus("good");
          setBlurDetected(false);
          const poses: CapturePose[] = ["front", "left", "right", "up", "down"];
          const currentIdx = poses.indexOf(capturePose);
          if (currentIdx < poses.length - 1) setCapturePose(poses[currentIdx + 1]);
        }
      };
      reader.readAsDataURL(file);
    },
    [capturePose],
  );

  const validate = (): boolean => {
    const newErrors: typeof errors = {};
    if (!form.studentId.trim()) newErrors.studentId = "Student ID is required";
    else if (existingIds.includes(form.studentId.trim())) newErrors.studentId = "Student ID already exists";
    if (!form.fullName.trim()) newErrors.fullName = "Full name is required";
    if (!form.department.trim()) newErrors.department = "Department is required";
    if (!form.email.trim()) newErrors.email = "Email is required";
    const capturedCount = Object.values(registrationProgress).filter(Boolean).length;
    if (capturedCount < 1) newErrors.faces = "At least one face image is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    onSave({ ...form, faceImages, registrationProgress });
    onClose();
  };

  const capturedCount = Object.values(registrationProgress).filter(Boolean).length;

  const update = (field: keyof StudentFormData, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-border bg-card p-4 shadow-xl"
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-[16px] font-semibold leading-6 text-foreground">Add Student</h2>
                <p className="mt-0.5 text-[13px] text-muted-foreground">Register a new student with face enrollment</p>
              </div>
              <button onClick={onClose} className="rounded-lg border border-border bg-muted/40 p-2 text-muted-foreground transition-colors hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
              <div className="space-y-3">
                <h3 className="text-[13px] font-semibold text-foreground">Face Registration</h3>

                <div className="relative aspect-video overflow-hidden rounded-xl border border-border bg-black">
                  <video ref={videoRef} className="h-full w-full object-cover" muted playsInline autoPlay />
                  <canvas ref={canvasRef} className="hidden" />
                  {!streamRef.current && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/80">
                      <Button variant="secondary" onClick={startWebcam}>
                        <Camera className="mr-2 h-4 w-4" /> Start Webcam
                      </Button>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={captureImage} disabled={!streamRef.current} className="flex-1">
                    <Camera className="mr-1.5 h-4 w-4" /> Capture
                  </Button>
                  <label className="flex-1 cursor-pointer">
                    <div className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-border bg-secondary px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-muted">
                      <Upload className="mr-1.5 h-4 w-4" /> Upload
                    </div>
                    <input type="file" accept="image/*" className="hidden" onChange={uploadImage} />
                  </label>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Current Pose: {poseLabels[capturePose]}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Capture at least one face image
                  </p>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {(Object.keys(poseLabels) as CapturePose[]).map((pose) => (
                    <div
                      key={pose}
                      className={`flex flex-col items-center gap-1 rounded-lg border p-1.5 text-center transition-colors ${
                        registrationProgress[pose]
                          ? "border-emerald-500/30 bg-emerald-500/10"
                          : capturePose === pose
                            ? "border-blue-500/40 bg-blue-500/10"
                            : "border-border bg-muted/30"
                      }`}
                    >
                      {registrationProgress[pose] ? (
                        <CheckCircle className="h-5 w-5 text-emerald-400" />
                      ) : (
                        <Camera className={`h-5 w-5 ${capturePose === pose ? "text-blue-500" : "text-muted-foreground"}`} />
                      )}
                      <span className="text-[10px] text-muted-foreground">{poseLabels[pose]}</span>
                    </div>
                  ))}
                </div>

                {faceImages.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {faceImages.map((img, i) => (
                      <div key={i} className="relative h-14 w-14 overflow-hidden rounded-lg border border-border">
                        <img src={img} alt={`Face ${i + 1}`} className="h-full w-full object-cover" />
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="rounded-lg border border-border bg-muted/30 p-2 text-center">
                    <p className="text-muted-foreground">Face Quality</p>
                    <p className={`mt-1 font-medium ${faceQuality === "good" ? "text-emerald-400" : faceQuality === "fair" ? "text-amber-400" : "text-muted-foreground"}`}>
                      {faceQuality ? (faceQuality === "good" ? "Good" : faceQuality === "fair" ? "Fair" : "Poor") : "â€”"}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/30 p-2 text-center">
                    <p className="text-muted-foreground">Lighting</p>
                    <p className={`mt-1 font-medium ${lightingStatus === "good" ? "text-emerald-400" : lightingStatus === "fair" ? "text-amber-400" : "text-muted-foreground"}`}>
                      {lightingStatus ? (lightingStatus === "good" ? "Good" : lightingStatus === "fair" ? "Fair" : "Poor") : "â€”"}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/30 p-2 text-center">
                    <p className="text-muted-foreground">Blur</p>
                    <p className={`mt-1 font-medium ${blurDetected ? "text-rose-400" : "text-emerald-400"}`}>
                      {blurDetected ? "Detected" : "Clear"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2">
                  <span className="text-[13px] text-muted-foreground">Captured</span>
                  <Badge tone={capturedCount >= 5 ? "success" : capturedCount >= 1 ? "info" : "default"}>
                    {capturedCount} / 5
                  </Badge>
                </div>

                {errors.faces && (
                  <div className="flex items-center gap-2 text-xs text-rose-400">
                    <AlertTriangle className="h-3 w-3" /> {errors.faces}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="text-[13px] font-semibold text-foreground">Student Details</h3>

                <Field label="Student Photo" error={undefined}>
                  <div className="flex items-center gap-3">
                    <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500/20 to-indigo-500/20 text-[16px] font-bold text-blue-500">
                      {form.fullName ? getInitials(form.fullName) : <User className="h-6 w-6" />}
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" onClick={startWebcam}>
                        <Camera className="mr-1.5 h-4 w-4" /> Camera
                      </Button>
                      <label className="cursor-pointer">
                        <div className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-secondary px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-muted">
                          <Upload className="mr-1.5 h-4 w-4" /> Upload
                        </div>
                        <input type="file" accept="image/*" className="hidden" onChange={uploadImage} />
                      </label>
                    </div>
                  </div>
                </Field>

                <Field label="Student ID" error={errors.studentId}>
                  <Input value={form.studentId} onChange={(e) => update("studentId", e.target.value)} placeholder="e.g. STU-2024-001" />
                </Field>

                <Field label="Full Name" error={errors.fullName}>
                  <Input value={form.fullName} onChange={(e) => update("fullName", e.target.value)} placeholder="e.g. John Doe" />
                </Field>

                <Field label="Department" error={errors.department}>
                  <Select value={form.department} onChange={(e) => update("department", e.target.value)}>
                    <option value="">Select department</option>
                    <option value="Computer Science">Computer Science</option>
                    <option value="Electronics">Electronics</option>
                    <option value="Mechanical">Mechanical</option>
                    <option value="Civil">Civil</option>
                    <option value="Electrical">Electrical</option>
                  </Select>
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Academic Year">
                    <Select value={form.academicYear} onChange={(e) => update("academicYear", e.target.value)}>
                      <option value="">Select</option>
                      <option value="1st Year">1st Year</option>
                      <option value="2nd Year">2nd Year</option>
                      <option value="3rd Year">3rd Year</option>
                      <option value="4th Year">4th Year</option>
                    </Select>
                  </Field>
                  <Field label="Class">
                    <Input value={form.class} onChange={(e) => update("class", e.target.value)} placeholder="e.g. A" />
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Section">
                    <Select value={form.section} onChange={(e) => update("section", e.target.value)}>
                      <option value="">Select</option>
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="C">C</option>
                    </Select>
                  </Field>
                  <Field label="Roll Number">
                    <Input value={form.rollNumber} onChange={(e) => update("rollNumber", e.target.value)} placeholder="e.g. 101" />
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Gender">
                    <Select value={form.gender} onChange={(e) => update("gender", e.target.value)}>
                      <option value="">Select</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </Select>
                  </Field>
                  <Field label="Date of Birth">
                    <Input type="date" value={form.dateOfBirth} onChange={(e) => update("dateOfBirth", e.target.value)} />
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Phone Number">
                    <Input value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder="e.g. +91-9876543210" />
                  </Field>
                  <Field label="Email" error={errors.email}>
                    <Input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="e.g. john@college.edu" />
                  </Field>
                </div>

                <Field label="Parent Name">
                  <Input value={form.parentName} onChange={(e) => update("parentName", e.target.value)} placeholder="Parent/Guardian name" />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Parent Phone">
                    <Input value={form.parentPhone} onChange={(e) => update("parentPhone", e.target.value)} placeholder="Parent phone" />
                  </Field>
                  <Field label="Parent Email">
                    <Input type="email" value={form.parentEmail} onChange={(e) => update("parentEmail", e.target.value)} placeholder="Parent email" />
                  </Field>
                </div>

                <Field label="Address">
                  <Textarea value={form.address} onChange={(e) => update("address", e.target.value)} placeholder="Full address" rows={2} />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Blood Group">
                    <Select value={form.bloodGroup} onChange={(e) => update("bloodGroup", e.target.value)}>
                      <option value="">Select</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                    </Select>
                  </Field>
                  <Field label="Emergency Contact">
                    <Input value={form.emergencyContact} onChange={(e) => update("emergencyContact", e.target.value)} placeholder="Emergency number" />
                  </Field>
                </div>

                <Field label="Accommodation">
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        name="accommodation"
                        checked={form.accommodationType === "Hosteller"}
                        onChange={() => update("accommodationType", "Hosteller")}
                        className="accent-blue-600"
                      />
                      Hosteller
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        name="accommodation"
                        checked={form.accommodationType === "Day Scholar"}
                        onChange={() => update("accommodationType", "Day Scholar")}
                        className="accent-blue-600"
                      />
                      Day Scholar
                    </label>
                  </div>
                </Field>

                <Field label="Notes">
                  <Textarea value={form.notes} onChange={(e) => update("notes", e.target.value)} placeholder="Additional notes..." rows={2} />
                </Field>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2 border-t border-border pt-3">
              <Button variant="secondary" onClick={onClose}>Cancel</Button>
              <Button onClick={handleSave}>
                <Save className="mr-2 h-4 w-4" /> Save Student
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}
