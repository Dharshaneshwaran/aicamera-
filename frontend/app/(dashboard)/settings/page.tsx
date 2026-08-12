"use client";

import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { MoonStar, ShieldCheck, SunMedium } from "lucide-react";
import { fetchSettings, safeguardQueryKeys, saveSettings } from "@/services/safeguard";
import { PageShell } from "@/components/page-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { StudentManagement } from "@/components/face-detection/student-management";

type SettingsForm = {
  threshold: number;
  emailNotifications: boolean;
  smsNotifications: boolean;
  pushNotifications: boolean;
  aiSummary: string;
};

export default function SettingsPage() {
  const { data } = useQuery({ queryKey: safeguardQueryKeys.settings, queryFn: fetchSettings });
  const { theme, setTheme } = useTheme();
  const { register, handleSubmit, setValue, control, reset } = useForm<SettingsForm>({
    defaultValues: {
      threshold: 72,
      emailNotifications: true,
      smsNotifications: false,
      pushNotifications: true,
      aiSummary: "Enable critical risk summaries for escalations.",
    },
  });

  useEffect(() => {
    if (data) {
      reset({
        threshold: data.threshold,
        emailNotifications: data.notifications.email,
        smsNotifications: data.notifications.sms,
        pushNotifications: data.notifications.push,
        aiSummary: "Enable critical risk summaries for escalations.",
      });
    }
  }, [data, reset]);

  const threshold = useWatch({ control, name: "threshold" });
  const emailNotifications = useWatch({ control, name: "emailNotifications" });
  const smsNotifications = useWatch({ control, name: "smsNotifications" });
  const pushNotifications = useWatch({ control, name: "pushNotifications" });

  const onSubmit = handleSubmit(async (values) => {
    await saveSettings(values);
    toast.success("Settings saved");
  });

  return (
    <PageShell
      eyebrow="Configuration"
      title="System settings"
      description="Manage profile, notifications, camera thresholds, student records, and theme preferences."
      actions={<Button type="button" variant="secondary">{theme === "dark" ? "Dark mode" : "Light mode"}</Button>}
    >
      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input defaultValue={data?.profile.name} placeholder="Full name" />
            <Input defaultValue={data?.profile.email} placeholder="Email address" />
            <Input defaultValue={data?.profile.role} placeholder="Role" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Theme switch</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-border bg-muted/30 p-3.5">
              <div>
                <p className="text-[13px] font-medium text-foreground">Dark theme</p>
                <p className="text-xs text-muted-foreground">Optimized for control room operations</p>
              </div>
              <Button type="button" variant="secondary" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
                {theme === "dark" ? <SunMedium className="mr-2 h-4 w-4" /> : <MoonStar className="mr-2 h-4 w-4" />}
                Toggle
              </Button>
            </div>
            <div className="rounded-xl border border-border bg-muted/20 p-3.5">
              <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-muted-foreground">Current alert threshold</p>
              <p className="mt-1 text-[28px] font-semibold leading-8 text-foreground">{threshold}%</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Notifications and Alert thresholds</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]" onSubmit={onSubmit}>
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-muted/30 p-3.5">
                <label className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-medium text-foreground">Email notifications</p>
                    <p className="text-xs text-muted-foreground">Send incidents to operations inbox</p>
                  </div>
                  <Switch checked={emailNotifications} onCheckedChange={(checked) => setValue("emailNotifications", checked)} />
                </label>
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-3.5">
                <label className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-medium text-foreground">SMS notifications</p>
                    <p className="text-xs text-muted-foreground">Urgent alerts for escalation chain</p>
                  </div>
                  <Switch checked={smsNotifications} onCheckedChange={(checked) => setValue("smsNotifications", checked)} />
                </label>
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-3.5">
                <label className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-medium text-foreground">Push notifications</p>
                    <p className="text-xs text-muted-foreground">Real-time browser alerts for the dashboard</p>
                  </div>
                  <Switch checked={pushNotifications} onCheckedChange={(checked) => setValue("pushNotifications", checked)} />
                </label>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[12px] font-medium text-muted-foreground">Alert threshold</label>
                <Input type="range" min="0" max="100" step="1" {...register("threshold", { valueAsNumber: true })} className="h-2 px-0" />
              </div>
              <div className="space-y-2">
                <label className="text-[12px] font-medium text-muted-foreground">Operational note</label>
                <Textarea {...register("aiSummary")} />
              </div>
              <Button type="submit" className="w-full">
                <ShieldCheck className="mr-2 h-4 w-4" />
                Save settings
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <StudentManagement />
    </PageShell>
  );
}
