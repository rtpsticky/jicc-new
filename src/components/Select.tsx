"use client";

import { useId, useState, useSyncExternalStore } from "react";
import ReactSelect, {
  components,
  type ClassNamesConfig,
  type GroupBase,
  type MultiValueProps,
  type OptionProps,
  type Props as RSProps,
} from "react-select";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type Option = { value: string; label: string; group?: string; hint?: string };
type Group = GroupBase<Option>;

/** แปลงรายการที่มี group ให้เป็นกลุ่มของ react-select (คงลำดับเดิม) */
export function groupOptions(options: Option[]): (Option | Group)[] {
  if (!options.some((o) => o.group)) return options;
  const out: Group[] = [];
  for (const o of options) {
    const last = out[out.length - 1];
    if (last && last.label === (o.group ?? "")) (last.options as Option[]).push(o);
    else out.push({ label: o.group ?? "", options: [o] });
  }
  return out;
}

/** สไตล์ react-select ให้เข้ากับธีม (Tailwind) */
function classNames(size: "md" | "sm"): ClassNamesConfig<Option, boolean, Group> {
  return {
    control: ({ isFocused, isDisabled, hasValue }) =>
      cn(
        "rounded-xl border bg-white shadow-sm transition",
        size === "sm" ? "min-h-[34px] px-2 text-xs" : "min-h-[42px] px-3 text-sm",
        isDisabled && "bg-slate-50 opacity-70",
        isFocused ? "border-brand-500 ring-4 ring-brand-100" : hasValue ? "border-brand-300 hover:border-brand-400" : "border-slate-300 hover:border-slate-400",
      ),
    valueContainer: () => "gap-1 py-1",
    placeholder: () => "text-slate-400",
    singleValue: () => "text-slate-900",
    input: () => "text-slate-900",
    indicatorsContainer: () => "gap-0.5 text-slate-400",
    clearIndicator: () => "rounded-md p-1 hover:bg-slate-100 hover:text-slate-700",
    dropdownIndicator: ({ isFocused }) => cn("rounded-md p-1 hover:text-slate-700", isFocused && "text-brand-600"),
    indicatorSeparator: () => "my-2 w-px bg-slate-200",
    multiValue: () => "items-center gap-0.5 rounded-md bg-brand-50 py-0.5 pl-2 pr-0.5 ring-1 ring-inset ring-brand-200/80",
    multiValueLabel: () => "max-w-40 truncate text-xs font-medium text-brand-800",
    multiValueRemove: () => "rounded p-0.5 text-brand-500 hover:bg-brand-100 hover:text-brand-800",
    menu: () => "mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10",
    menuList: () => "max-h-72 p-1",
    groupHeading: () => "px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400",
    option: ({ isFocused, isSelected, isDisabled }) =>
      cn(
        "!flex cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-2 !text-sm",
        isDisabled && "cursor-not-allowed opacity-40",
        isSelected ? "bg-brand-50 text-brand-800" : isFocused ? "bg-slate-50 text-slate-900" : "text-slate-700",
      ),
    noOptionsMessage: () => "px-3 py-4 text-sm text-slate-400",
    loadingMessage: () => "px-3 py-4 text-sm text-slate-400",
    menuPortal: () => "!z-[80]",
  };
}

/** ช่องติ๊กหน้าตัวเลือก (เฉพาะแบบเลือกหลายรายการ) */
function CheckOption(props: OptionProps<Option, boolean, Group>) {
  return (
    <components.Option {...props}>
      {props.isMulti && (
        <span
          className={cn(
            "mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border",
            props.isSelected ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white",
          )}
        >
          {props.isSelected && <Check className="h-3 w-3" />}
        </span>
      )}
      <span className="min-w-0 flex-1">
        {props.data.label}
        {props.data.hint && <span className="block text-xs text-slate-400">{props.data.hint}</span>}
      </span>
      {!props.isMulti && props.isSelected && <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />}
    </components.Option>
  );
}

const MAX_CHIPS = 2;
/** แสดง chip ไม่เกิน 2 อัน ที่เหลือรวมเป็น +n (ชี้เมาส์เห็นทั้งหมด) */
function CompactMultiValue(props: MultiValueProps<Option, boolean, Group>) {
  const all = props.getValue();
  if (props.index < MAX_CHIPS) return <components.MultiValue {...props} />;
  if (props.index > MAX_CHIPS) return null;
  const rest = all.slice(MAX_CHIPS);
  return (
    <span title={rest.map((o) => o.label).join("\n")} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-200">
      +{rest.length}
    </span>
  );
}

const Comp = { Option: CheckOption, MultiValue: CompactMultiValue };

const noop = () => () => {};
/** true เฉพาะฝั่ง browser (ใช้กำหนด portal ของเมนู) */
function useMounted() {
  return useSyncExternalStore(noop, () => true, () => false);
}

function noOptions(lang: "th" | "en") {
  return () => (lang === "th" ? "ไม่พบตัวเลือก" : "No options");
}

/** ใช้แทน <select> ในฟอร์ม: ส่งค่าผ่าน hidden input ชื่อ `name` */
export function Select({
  name,
  options,
  defaultValue,
  value,
  onChange,
  placeholder,
  required,
  clearable = true,
  searchable = true,
  disabled,
  size = "md",
  lang = "th",
  className,
}: {
  name?: string;
  options: Option[];
  defaultValue?: string | null;
  value?: string | null;
  onChange?: (v: string | null) => void;
  placeholder?: string;
  required?: boolean;
  clearable?: boolean;
  searchable?: boolean;
  disabled?: boolean;
  size?: "md" | "sm";
  lang?: "th" | "en";
  className?: string;
}) {
  const id = useId();
  const mounted = useMounted();
  const [inner, setInner] = useState<string | null>(defaultValue ?? null);
  const current = value !== undefined ? value : inner;
  const selected = options.find((o) => o.value === current) ?? null;
  const props: RSProps<Option, false, Group> = {
    instanceId: id,
    name,
    options: groupOptions(options),
    value: selected,
    onChange: (o) => {
      const v = o?.value ?? null;
      setInner(v);
      onChange?.(v);
    },
    placeholder: placeholder ?? (lang === "th" ? "เลือก…" : "Select…"),
    required,
    isClearable: clearable && !required,
    isSearchable: searchable,
    isDisabled: disabled,
    unstyled: true,
    classNames: classNames(size) as ClassNamesConfig<Option, false, Group>,
    components: Comp as RSProps<Option, false, Group>["components"],
    noOptionsMessage: noOptions(lang),
    menuPortalTarget: mounted ? document.body : null,
    menuPlacement: "auto",
    className,
  };
  return <ReactSelect {...props} />;
}

/** เลือกหลายรายการ (ค่าเป็น string[]) */
export function MultiSelect({
  options,
  value,
  onChange,
  placeholder,
  searchable = true,
  name,
  lang = "th",
  className,
}: {
  options: Option[];
  value: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
  searchable?: boolean;
  name?: string;
  lang?: "th" | "en";
  className?: string;
}) {
  const id = useId();
  const mounted = useMounted();
  const selected = value.map((v) => options.find((o) => o.value === v)).filter((o): o is Option => !!o);
  const props: RSProps<Option, true, Group> = {
    instanceId: id,
    isMulti: true,
    name,
    options: groupOptions(options),
    value: selected,
    onChange: (os) => onChange(os.map((o) => o.value)),
    placeholder,
    isSearchable: searchable,
    isClearable: true,
    closeMenuOnSelect: false,
    hideSelectedOptions: false,
    unstyled: true,
    classNames: classNames("md") as ClassNamesConfig<Option, true, Group>,
    components: Comp as RSProps<Option, true, Group>["components"],
    noOptionsMessage: noOptions(lang),
    menuPortalTarget: mounted ? document.body : null,
    menuPlacement: "auto",
    className,
  };
  return <ReactSelect {...props} />;
}
