interface SnapshotPoint {
  dateStr: string;
  minPriceCny: number;
  medianPriceCny: number;
}

export function PriceTrendChart({ points }: { points: SnapshotPoint[] }) {
  if (!points || points.length < 2) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
        历史采集天数不足 2 天，持续运行定时任务后将自动绘制底价与中位价曲线。
      </div>
    );
  }

  const width = 560;
  const height = 140;
  const padX = 16;
  const padY = 18;

  const allValues = points.flatMap((p) => [p.minPriceCny, p.medianPriceCny]);
  const minVal = Math.min(...allValues) * 0.92;
  const maxVal = Math.max(...allValues) * 1.06 || 100;
  const range = Math.max(1, maxVal - minVal);

  const toCoord = (idx: number, val: number) => {
    const x = padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = height - padY - ((val - minVal) / range) * (height - padY * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  };

  const minPolyline = points.map((p, i) => toCoord(i, p.minPriceCny)).join(" ");
  const medPolyline = points.map((p, i) => toCoord(i, p.medianPriceCny)).join(" ");
  const latest = points[points.length - 1];

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-700">
          近 {points.length} 天真实底价与市场中位价走势
        </span>
        <div className="flex items-center gap-4 font-semibold">
          <span className="flex items-center gap-1.5 text-emerald-600">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />
            有货底价 ¥{latest.minPriceCny.toFixed(2)}
          </span>
          <span className="flex items-center gap-1.5 text-blue-600">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-blue-500" />
            中位价 ¥{latest.medianPriceCny.toFixed(2)}
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-32 overflow-visible"
        role="img"
        aria-label="历史价格趋势曲线"
      >
        <line
          x1={padX}
          y1={height - padY}
          x2={width - padX}
          y2={height - padY}
          stroke="#cbd5e1"
          strokeWidth="1"
        />
        <polyline
          fill="none"
          stroke="#2563eb"
          strokeWidth="1.8"
          strokeDasharray="4 3"
          points={medPolyline}
        />
        <polyline
          fill="none"
          stroke="#059669"
          strokeWidth="2.4"
          points={minPolyline}
        />
      </svg>

      <div className="mt-1 flex justify-between text-[11px] text-slate-400">
        <span>{points[0].dateStr}</span>
        <span>{points[Math.floor(points.length / 2)].dateStr}</span>
        <span>{latest.dateStr}</span>
      </div>
    </div>
  );
}
