import { cn } from "@/lib/utils";
import { titleCase } from "@/lib/format";

const barColors = ["bg-primary", "bg-tertiary", "bg-success", "bg-info", "bg-warning", "bg-red-700"];

export function BarList({
  items,
  className,
  formatValue,
}: {
  items: { label: string; value: number }[];
  className?: string;
  formatValue?: (value: number) => string;
}) {
  const max = Math.max(1, ...items.map((item) => item.value));

  return (
    <div className={cn("space-y-3", className)}>
      {items.map((item, index) => (
        <div key={item.label}>
          <div className="mb-1 flex items-center justify-between gap-3 text-xs">
            <span className="font-medium text-on-surface">{titleCase(item.label)}</span>
            <span className="text-secondary">
              {formatValue ? formatValue(item.value) : item.value.toLocaleString("en-IN")}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-surface-container">
            <div
              className={cn("h-full rounded-full", barColors[index % barColors.length])}
              style={{ width: `${Math.max(3, (item.value / max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
      {items.length === 0 ? <p className="text-xs text-secondary">No data yet.</p> : null}
    </div>
  );
}

export function DonutChart({
  segments,
  centerLabel,
  centerValue,
}: {
  segments: { label: string; value: number; color: string }[];
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0) || 1;
  const stops = segments.map((segment, index) => {
    const start =
      (segments.slice(0, index).reduce((sum, prev) => sum + prev.value, 0) / total) * 100;
    const end =
      (segments.slice(0, index + 1).reduce((sum, prev) => sum + prev.value, 0) / total) * 100;
    return `${segment.color} ${start}% ${end}%`;
  });

  return (
    <div className="flex flex-wrap items-center gap-6">
      <div
        className="relative grid size-40 place-items-center rounded-full"
        style={{ background: `conic-gradient(${stops.join(", ") || "#e9e4dc 0 100%"})` }}
      >
        <div className="grid size-24 place-items-center rounded-full bg-white text-center">
          <div>
            <p className="font-display text-2xl leading-none">{centerValue ?? total}</p>
            {centerLabel ? (
              <p className="mt-1 text-[0.55rem] uppercase tracking-[0.14em] text-secondary">
                {centerLabel}
              </p>
            ) : null}
          </div>
        </div>
      </div>
      <ul className="space-y-2 text-xs">
        {segments.map((segment) => (
          <li key={segment.label} className="flex items-center gap-2">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: segment.color }} />
            <span className="text-secondary">{titleCase(segment.label)}</span>
            <span className="ml-auto font-semibold">{segment.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
