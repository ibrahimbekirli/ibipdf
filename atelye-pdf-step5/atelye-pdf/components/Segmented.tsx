"use client";

type Props<T extends string> = {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
};

export default function Segmented<T extends string>({ label, value, onChange, options }: Props<T>) {
  return (
    <div>
      <p className="mb-1.5 text-[13px] font-medium">{label}</p>
      <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap border border-neutral-300">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={`h-9 px-3 text-[13px] font-medium transition-colors ${
              value === o.value ? "bg-ink text-white" : "bg-surface text-neutral-700 hover:text-ink"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
