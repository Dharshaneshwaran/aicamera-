"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { motion } from "framer-motion";
import { ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/auth-context";
import { loginWithJwt } from "@/services/safeguard";
import type { LoginFormValues } from "@/types/safeguard";
import { toast } from "sonner";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginFormValues>({
    defaultValues: {
      email: "meera.iyer@safeguard.ai",
      password: "password123",
      rememberMe: true,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const result = await loginWithJwt(values);
      login({
        token: result.token,
        refreshToken: result.refresh_token,
        user: result.user,
        rememberMe: values.rememberMe,
      });
      toast.success("JWT authentication complete");
      router.push("/dashboard");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Login failed";
      toast.error(message.includes("401") ? "Invalid email or password" : message);
    }
  });

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div className="absolute inset-0 bg-muted/50" />
      <div className="relative mx-auto flex min-h-screen max-w-7xl items-center px-4 py-10">
        <div className="grid w-full gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col justify-center"
          >
            <div className="inline-flex w-fit items-center gap-2 rounded-md border border-teal-400/20 bg-teal-500/10 px-4 py-2 text-sm text-primary">
              <Sparkles className="h-4 w-4" />
              Campus safety operations
            </div>
            <h1 className="mt-6 max-w-2xl text-5xl font-semibold tracking-tight text-foreground md:text-6xl">
              Help staff respond to incidents across campus.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground md:text-lg">
              A premium monitoring console for student safety with live detections,
              risk analytics, JWT auth, and fast incident response workflows.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                ["38", "Active cameras"],
                ["2,482", "Students monitored"],
                ["94%", "Coverage today"],
              ].map(([value, label]) => (
                <Card key={label} className="border-border bg-card">
                  <CardContent className="p-5">
                    <p className="text-2xl font-semibold text-foreground">{value}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{label}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08 }}
          >
            <Card className="border-border bg-card shadow-sm">
              <CardContent className="p-8">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-md bg-blue-500/15 text-primary ring-1 ring-teal-400/20">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Sign in to Safeguard</p>
                    <p className="text-sm text-muted-foreground">JWT authentication for operations staff</p>
                  </div>
                </div>

                <form className="mt-8 space-y-5" onSubmit={onSubmit}>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Email</label>
                    <Input type="email" placeholder="you@example.com" {...register("email", { required: true })} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Password</label>
                    <Input type="password" placeholder="********" {...register("password", { required: true })} />
                  </div>

                  <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
                    <label className="flex items-center gap-2">
                      <Checkbox {...register("rememberMe")} defaultChecked />
                      Remember me
                    </label>
                    <button type="button" className="text-primary transition hover:text-primary">
                      Forgot password?
                    </button>
                  </div>

                  <Button type="submit" className="h-12 w-full rounded-md" disabled={isSubmitting}>
                    {isSubmitting ? "Signing in..." : "Sign in"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}






