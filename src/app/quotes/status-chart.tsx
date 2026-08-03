import type { QuoteStatus } from "@prisma/client";

const STATUS_ORDER: QuoteStatus[] = ["draft", "sent", "won", "lost"];

const STATUS_LABEL: Record<QuoteStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  won: "Won",
  lost: "Lost",
};

// Fixed status semantics, not a categorical series — draft is neutral, sent is
// in-progress, won/lost are the two outcomes. Never reused for arbitrary series.
const STATUS_COLOR: Record<QuoteStatus, string> = {
  draft: "var(--subtle-foreground)",
  sent: "var(--status-warning)",
  won: "var(--status-good)",
  lost: "var(--status-critical)",
};

const BAR_HEIGHT = 20;
const ROW_GAP = 14;
const CHART_WIDTH = 320;
const LABEL_WIDTH = 48;

export default function StatusChart({ counts }: { counts: Record<QuoteStatus, number> }) {
  const max = Math.max(1, ...STATUS_ORDER.map((s) => counts[s]));
  const total = STATUS_ORDER.reduce((sum, s) => sum + counts[s], 0);
  const trackWidth = CHART_WIDTH - LABEL_WIDTH;
  const rowHeight = BAR_HEIGHT + ROW_GAP;

  if (total === 0) {
    return (
      <p className="text-sm" style={{ color: "var(--subtle-foreground)" }}>
        No quotes yet — status breakdown will show up here once you create some.
      </p>
    );
  }

  return (
    <svg
      role="img"
      aria-label={`Quotes by status: ${STATUS_ORDER.map((s) => `${STATUS_LABEL[s]} ${counts[s]}`).join(", ")}`}
      width="100%"
      viewBox={`0 0 ${CHART_WIDTH} ${STATUS_ORDER.length * rowHeight - ROW_GAP}`}
    >
      {STATUS_ORDER.map((status, i) => {
        const count = counts[status];
        const barWidth = (count / max) * (trackWidth - 28);
        const y = i * rowHeight;
        return (
          <g key={status}>
            <title>
              {STATUS_LABEL[status]}: {count}
            </title>
            <text
              x={0}
              y={y + BAR_HEIGHT / 2}
              dominantBaseline="middle"
              fontSize="12"
              fill="var(--muted-foreground)"
            >
              {STATUS_LABEL[status]}
            </text>
            {/* rounded data-end, squared off at the baseline (left edge) via the patch rect */}
            <rect
              x={LABEL_WIDTH}
              y={y}
              width={Math.max(barWidth, 3)}
              height={BAR_HEIGHT}
              rx={4}
              fill={STATUS_COLOR[status]}
            />
            <rect x={LABEL_WIDTH} y={y} width={4} height={BAR_HEIGHT} fill={STATUS_COLOR[status]} />
            <text
              x={LABEL_WIDTH + Math.max(barWidth, 3) + 8}
              y={y + BAR_HEIGHT / 2}
              dominantBaseline="middle"
              fontSize="12"
              fontWeight={600}
              fill="var(--foreground)"
            >
              {count}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
