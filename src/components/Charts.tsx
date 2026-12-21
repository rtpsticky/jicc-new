"use client";

import { useState, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3, Table2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type Datum = { name: string; value: number; color?: string; href?: string };

const AXIS = { fontSize: 12, fill: "var(--viz-axis)" };

function TooltipBox({ active, payload, unit = "" }: { active?: boolean; payload?: { payload: Datum }[]; unit?: string }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      <div className="flex items-center gap-2 font-medium text-slate-800">
        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: d.color ?? "var(--viz-series)" }} />
        {d.name}
      </div>
      <div className="mt-0.5 text-slate-600">
        {d.value.toLocaleString()} {unit}
      </div>
    </div>
  );
}

/** กรอบกราฟ + ปุ่มสลับเป็นตาราง (เข้าถึงได้โดยไม่ต้องอาศัยสี) */
export function ChartCard({
  title,
  subtitle,
  data,
  legend,
  children,
  className,
  tableLabel = "ตาราง",
  chartLabel = "กราฟ",
}: {
  title: string;
  subtitle?: string;
  data: Datum[];
  unit?: string;
  legend?: ReactNode;
  children: ReactNode;
  className?: string;
  tableLabel?: string;
  chartLabel?: string;
}) {
  const [table, setTable] = useState(false);
  return (
    <section className={cn("card flex flex-col p-5", className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-slate-800">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 rounded-lg border border-slate-200 p-0.5">
          <button type="button" onClick={() => setTable(false)} className={cn("rounded-md p-1.5", !table ? "bg-brand-50 text-brand-700" : "text-slate-400 hover:text-slate-700")} aria-label={chartLabel} title={chartLabel}>
            <BarChart3 className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => setTable(true)} className={cn("rounded-md p-1.5", table ? "bg-brand-50 text-brand-700" : "text-slate-400 hover:text-slate-700")} aria-label={tableLabel} title={tableLabel}>
            <Table2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      {legend && !table && <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">{legend}</div>}
      <div className="flex-1">
        {table ? (
          <div className="max-h-96 overflow-auto rounded-lg border border-slate-100">
            <table className="table-base">
              <tbody>
                {data.map((d) => (
                  <tr key={d.name}>
                    <td className="text-slate-700">{d.name}</td>
                    <td className="text-right tabular-nums font-medium text-slate-900">{d.value.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : data.length === 0 || data.every((d) => d.value === 0) ? (
          <div className="grid h-40 place-items-center text-sm text-slate-400">—</div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

export function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
      {label}
    </span>
  );
}

/** แท่งแนวนอน — หมวดหมู่ยาว ๆ (พื้นที่, กลุ่มโรค, ขอบเขต ฯลฯ) */
export function HBar({ data, unit, onSelect }: { data: Datum[]; unit?: string; onSelect?: (d: Datum) => void }) {
  const h = Math.max(120, data.length * 34 + 16);
  return (
    <ResponsiveContainer width="100%" height={h}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }} barCategoryGap={6}>
        <CartesianGrid horizontal={false} stroke="var(--viz-grid)" strokeDasharray="3 3" />
        <XAxis type="number" tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
        <YAxis type="category" dataKey="name" tick={AXIS} axisLine={false} tickLine={false} width={190} interval={0} />
        <Tooltip content={<TooltipBox unit={unit} />} cursor={{ fill: "rgba(8,145,178,0.06)" }} />
        <Bar isAnimationActive={false}
          dataKey="value"
          radius={[0, 4, 4, 0]}
          maxBarSize={22}
          onClick={onSelect ? (d) => onSelect(d.payload as Datum) : undefined}
          className={onSelect ? "cursor-pointer" : undefined}
        >
          {data.map((d) => (
            <Cell key={d.name} fill={d.color ?? "var(--viz-series)"} />
          ))}
          <LabelList dataKey="value" position="right" style={{ fontSize: 12, fill: "#334155", fontWeight: 500 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** แท่งแนวตั้ง — ลำดับเวลา (รายปี) */
export function VBar({ data, unit, height = 240 }: { data: Datum[]; unit?: string; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 18, right: 8, bottom: 0, left: -16 }} barCategoryGap="20%">
        <CartesianGrid vertical={false} stroke="var(--viz-grid)" strokeDasharray="3 3" />
        <XAxis dataKey="name" tick={AXIS} axisLine={{ stroke: "var(--viz-grid)" }} tickLine={false} />
        <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip content={<TooltipBox unit={unit} />} cursor={{ fill: "rgba(8,145,178,0.06)" }} />
        <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={44} isAnimationActive={false}>
          {data.map((d) => (
            <Cell key={d.name} fill={d.color ?? "var(--viz-series)"} />
          ))}
          <LabelList dataKey="value" position="top" style={{ fontSize: 11, fill: "#475569" }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
