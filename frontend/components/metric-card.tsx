import { ArrowDownRight, ArrowUpRight, LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function MetricCard({
  label,
  value,
  change,
  trend,
  icon: Icon,
}: {
  label: string;
  value: string;
  change: string;
  trend: "up" | "down";
  icon: LucideIcon;
}) {
  return (
    <Card className="relative overflow-hidden">

      <CardContent className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[12px] text-muted-foreground">{label}</p>
          <p className="mt-1 text-[28px] leading-8 font-semibold tracking-tight text-foreground">{value}</p>
          <div className={cn("mt-2 flex items-center gap-1 text-[11px] font-medium", trend === "up" ? "text-emerald-400" : "text-rose-400")}>
            {trend === "up" ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
            {change}
          </div>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-blue-50 text-primary ring-1 ring-blue-100">
          <Icon className="h-[18px] w-[18px]" />
        </div>
      </CardContent>
    </Card>
  );
}










