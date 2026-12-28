import { useEffect, useRef, useState, type ReactNode } from "react";
import { money0 } from "../engine/money";
import type { Cents } from "../engine/types";

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, e.contentRect.width)));
    ro.observe(ref.current!);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

const short = (c: Cents) => {
  const v = c / 100, a = Math.abs(v);
  if (a < 10_000) return money0(c);
  return money0(Math.round(v / 1000) * 100).replace(/(\d)(?!.*\d)/, "$1K");
};

/** Round tick values covering lo..hi, always including zero. */
function scale(lo: Cents, hi: Cents) {
  lo = Math.min(0, lo); hi = Math.max(0, hi);
  if (hi === lo) hi = lo + 10000;
  const raw = (hi - lo) / 4, p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= raw)!;
  const a = Math.floor(lo / step), b = Math.ceil(hi / step);
  return Array.from({ length: b - a + 1 }, (_, i) => (a + i) * step);
}

interface LineProps {
  label: string;
  points: { label: string; value: Cents }[];
  /** A second line on the same scale, drawn dashed. */
  other?: Cents[];
  step?: boolean;
  mark?: { index: number; text: string };
  tip: (i: number) => ReactNode;
}
const H = 250, TOP = 26, BOTTOM = 28, LEFT = 58, RIGHT = 12;

export function LineChart({ label, points, other, step, mark, tip }: LineProps) {
  const [ref, w] = useWidth();
  const [at, setAt] = useState<number | null>(null);
  const all = [...points.map((p) => p.value), ...(other ?? [])];
  const ticks = scale(Math.min(...all), Math.max(...all));
  const lo = ticks[0], hi = ticks[ticks.length - 1];
  const n = points.length;
  const x = (i: number) => LEFT + (n < 2 ? 0 : (i / (n - 1)) * (w - LEFT - RIGHT));
  const y = (v: Cents) => TOP + ((hi - v) / (hi - lo)) * (H - TOP - BOTTOM);
  const path = (vs: Cents[]) => vs.map((v, i) => (i ? (step ? `H${x(i)}V${y(v)}` : `L${x(i)} ${y(v)}`) : `M${x(0)} ${y(v)}`)).join("");
  const line = path(points.map((p) => p.value));
  const gap = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((w - LEFT) / 84))));
  const pick = (cx: number) => {
    const box = ref.current!.getBoundingClientRect();
    setAt(Math.min(n - 1, Math.max(0, Math.round(((cx - box.left - LEFT) / (w - LEFT - RIGHT)) * (n - 1)))));
  };
  const mx = mark && x(mark.index);
  return (
    <div className="chart" ref={ref} tabIndex={0} role="group" aria-label={label + ". Use the arrow keys to read values."}
      onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
      onKeyDown={(e) => {
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (d) { e.preventDefault(); e.stopPropagation(); setAt((i) => Math.min(n - 1, Math.max(0, (i ?? (d > 0 ? -1 : n)) + d))); }
      }}>
      <svg width={w} height={H} aria-hidden="true">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={LEFT} x2={w - RIGHT} y1={y(t)} y2={y(t)} className={t === 0 ? "axis" : "grid"} />
            <text x={LEFT - 8} y={y(t) + 4} textAnchor="end">{short(t)}</text>
          </g>
        ))}
        {points.map((p, i) => i % gap === 0 && (i === 0 || x(i) < w - 30) && (
          <text key={i} x={x(i)} y={H - 8} textAnchor={i ? "middle" : "start"}>{p.label}</text>
        ))}
        <path d={`${line}V${y(0)}H${x(0)}Z`} className="wash" />
        <path d={line} className="line" />
        {other && <path d={path(other)} className="line two" />}
        {mark && (
          <g>
            <circle cx={mx} cy={y(points[mark.index].value)} r="5" className="dot" />
            <text x={Math.min(w - RIGHT - 4, Math.max(LEFT + 4, mx!))} y={(() => { const m = y(points[mark.index].value); return m + 24 < H - BOTTOM ? m + 22 : m - 12; })()} className="strong"
              textAnchor={mx! < LEFT + 90 ? "start" : mx! > w - 90 ? "end" : "middle"}>{mark.text}</text>
          </g>
        )}
        {at !== null && points[at] && (
          <g>
            <line x1={x(at)} x2={x(at)} y1={TOP} y2={H - BOTTOM} className="cross" />
            <circle cx={x(at)} cy={y(points[at].value)} r="5" className="dot" />
          </g>
        )}
      </svg>
      {at !== null && points[at] && (
        <div className="tip" role="status" style={x(at) > w / 2 ? { right: w - x(at) + 10 } : { left: x(at) + 10 }}>{tip(at)}</div>
      )}
    </div>
  );
}

export function Columns({ rows, names }: { rows: { label: string; a: Cents; b: Cents }[]; names: [string, string] }) {
  const [ref, w] = useWidth();
  const [at, setAt] = useState<number | null>(null);
  const ticks = scale(0, Math.max(...rows.flatMap((r) => [r.a, r.b])));
  const hi = ticks[ticks.length - 1];
  const y = (v: Cents) => TOP + ((hi - v) / hi) * (H - TOP - BOTTOM);
  const band = (w - LEFT - RIGHT) / rows.length;
  const bw = Math.min(24, Math.max(3, (band - 10) / 2 - 1));
  const bar = (x: number, v: Cents, cls: string) => {
    const t = y(Math.max(0, v)), b = y(0), r = Math.min(4, b - t, bw / 2);
    return <path d={`M${x} ${b}V${t + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${b}Z`} className={cls} />;
  };
  return (
    <>
      <p className="legend"><span><i className="s1" />{names[0]}</span><span><i className="s2" />{names[1]}</span></p>
      <div className="chart" ref={ref} onPointerLeave={() => setAt(null)}>
        <svg width={w} height={H} role="img" aria-label={`${names[0]} and ${names[1]} by month. The table below has the values.`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={LEFT} x2={w - RIGHT} y1={y(t)} y2={y(t)} className={t === 0 ? "axis" : "grid"} />
              <text x={LEFT - 8} y={y(t) + 4} textAnchor="end">{short(t)}</text>
            </g>
          ))}
          {rows.map((r, i) => {
            const c = LEFT + band * (i + 0.5);
            return (
              <g key={i} onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)}>
                <rect x={LEFT + band * i} y={TOP} width={band} height={H - TOP - BOTTOM} className={at === i ? "hit on" : "hit"} />
                {bar(c - bw - 1, r.a, "s1")}{bar(c + 1, r.b, "s2")}
                <text x={c} y={H - 8} textAnchor="middle">{band > 34 || i % 2 === 0 ? r.label : ""}</text>
              </g>
            );
          })}
        </svg>
        {at !== null && rows[at] && (
          <div className="tip" style={at >= rows.length / 2 ? { right: w - LEFT - band * at + 6 } : { left: LEFT + band * (at + 1) + 6 }}>
            <b>{rows[at].label}</b><span>{names[0]} {money0(rows[at].a)}</span><span>{names[1]} {money0(rows[at].b)}</span>
          </div>
        )}
      </div>
    </>
  );
}
