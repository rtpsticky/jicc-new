"use client";

import { MultiSelect as RSMulti, Select, type Option } from "./Select";

export type { Option };

/** ตัวเลือกแบบ react-select (คง API เดิม: value เป็น string[]) */
export default function MultiSelect({
  options,
  value,
  onChange,
  placeholder,
  searchable = true,
  single,
  lang,
}: {
  options: Option[];
  value: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
  searchable?: boolean;
  /** ไม่ใช้แล้ว (react-select แสดงเป็น chip) คงไว้เพื่อความเข้ากันได้ */
  selectedLabel?: string;
  single?: boolean;
  lang?: "th" | "en";
}) {
  if (single)
    return (
      <Select
        options={options}
        value={value[0] ?? null}
        onChange={(v) => onChange(v ? [v] : [])}
        placeholder={placeholder}
        searchable={searchable}
        lang={lang}
      />
    );
  return <RSMulti options={options} value={value} onChange={onChange} placeholder={placeholder} searchable={searchable} lang={lang} />;
}
