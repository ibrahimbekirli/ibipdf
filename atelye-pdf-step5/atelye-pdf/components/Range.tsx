"use client";
import { useId } from "react";

export default function Range({
  label, value, min, max, step = 1, unit = "%", onChange,
}: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  const id = useId();
  return (
    <div className="min-w-[200px]">
      <div className="mb-1.5 flex items-baseline justify-between text-[13px]">
        <label htmlFor={id} className="font-medium">{label}</label>
        <span className="num text-neutral-500">{value}{unit}</span>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-accent" />
    </div>
  );
}
