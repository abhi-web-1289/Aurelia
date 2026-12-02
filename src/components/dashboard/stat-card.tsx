import {
  BarChart3,
  Building2,
  Calendar,
  CreditCard,
  FileText,
  Flag,
  Heart,
  Inbox,
  MessageSquare,
  Scale,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  building: Building2,
  calendar: Calendar,
  file: FileText,
  heart: Heart,
  message: MessageSquare,
  inbox: Inbox,
  shield: ShieldCheck,
  users: Users,
  chart: BarChart3,
  card: CreditCard,
  flag: Flag,
  scale: Scale,
};

export function StatCard({
  label,
  value,
  hint,
  icon = "chart",
  tone = "neutral",
  className,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: keyof typeof icons | string;
  tone?: "neutral" | "gold" | "success" | "warning" | "danger";
  className?: string;
}) {
  const Icon = icons[icon] ?? BarChart3;
  const tones = {
    neutral: "bg-primary text-surface",
    gold: "bg-tertiary-light text-tertiary",
    success: "bg-success-bg text-success",
    warning: "bg-warning-bg text-warning",
    danger: "bg-red-50 text-red-700",
  };

  return (
    <div
      className={cn(
        "rounded-[20px] border border-outline-variant bg-white/80 p-4 shadow-soft sm:p-5",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-secondary">
            {label}
          </p>
          <p className="mt-2 font-display text-3xl leading-none">{value}</p>
        </div>
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", tones[tone])}>
          <Icon className="size-[18px]" strokeWidth={1.8} />
        </span>
      </div>
      {hint ? <p className="mt-3 text-[0.7rem] leading-relaxed text-secondary">{hint}</p> : null}
    </div>
  );
}
