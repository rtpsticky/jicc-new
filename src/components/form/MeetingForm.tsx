"use client";

import { useState } from "react";
import { AlertCircle, FileText, ImagePlus, Paperclip, Trash2, Undo2, Upload } from "lucide-react";
import { saveMeeting } from "@/app/actions/records";
import SubmitButton from "@/components/SubmitButton";
import MultiSelect from "@/components/MultiSelect";
import { CheckOther, Q, RadioOther, Section, type Opt } from "./fields";
import { cn } from "@/lib/utils";
import { useKeepForm } from "./useKeepForm";

export type MeetingFormOptions = {
  meetingFormat: Opt[];
  meetingDuration: Opt[];
  organizationType: Opt[];
  organization: Opt[];
  workArea: Opt[];
  targetGroup: Opt[];
  diseaseGroup: Opt[];
  scope: Opt[];
};

export type MeetingInitial = {
  id?: number;
  meetingName?: string;
  meetingDate?: string;
  meetingFormatId?: number;
  meetingDurationId?: number;
  organizerTypeId?: number | null;
  organizerId?: number | null;
  organizerOther?: string | null;
  participants?: number[];
  participantsNotSure?: boolean;
  participantsNumber?: number | null;
  objective?: string;
  conclusion?: string | null;
  remark?: string | null;
  workArea?: number[];
  targetGroup?: number[];
  diseaseGroup?: number[];
  scope?: number[];
  other?: Record<string, string>;
  attachments?: { id: number; kind: string; name: string; href: string }[];
};

function FilePick({ name, accept, multiple, icon, label, hint }: { name: string; accept: string; multiple?: boolean; icon: React.ReactNode; label: string; hint: string }) {
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <label className="group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/60 px-4 py-6 text-center transition hover:border-brand-400 hover:bg-brand-50/50">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-brand-600 shadow-sm">{icon}</span>
      <span className="mt-2 text-sm font-medium text-slate-700">{label}</span>
      <span className="text-xs text-slate-500">{hint}</span>
      {picked.length > 0 && (
        <span className="mt-3 flex flex-wrap justify-center gap-1">
          {picked.map((p) => (
            <span key={p} className="chip bg-brand-100 text-brand-800">{p}</span>
          ))}
        </span>
      )}
      <input
        type="file"
        name={name}
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(e) => setPicked([...(e.target.files ?? [])].map((f) => f.name))}
      />
    </label>
  );
}

export default function MeetingForm({ options, initial = {}, th, staff }: { options: MeetingFormOptions; initial?: MeetingInitial; th: boolean; staff: boolean }) {
  const { state, onSubmit, pending } = useKeepForm(saveMeeting, undefined);
  const fe = state?.fieldErrors ?? {};
  const o = initial.other ?? {};
  const other = th ? "อื่น ๆ (โปรดระบุ)" : "Other (please specify)";
  const [organizer, setOrganizer] = useState<string[]>(initial.organizerId ? [String(initial.organizerId)] : initial.organizerOther ? ["other"] : []);
  const [organizerOther, setOrganizerOther] = useState(initial.organizerOther ?? "");
  const [removed, setRemoved] = useState<number[]>([]);
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(initial.meetingDate ?? "");
  const dateWarn = date && (date > today ? (th ? "วันที่อยู่ในอนาคต — โปรดตรวจสอบ" : "Date is in the future") : date < "2019-01-01" ? (th ? "วันที่ก่อนปี 2562 — โปรดตรวจสอบ" : "Date is before 2019") : null);

  const orgOptions = [
    ...options.organization.map((x) => ({ value: String(x.id), label: x.sub ? `${x.label} — ${x.sub}` : x.label, group: x.group })),
    { value: "other", label: other },
  ];

  return (
    <form onSubmit={onSubmit} className="space-y-10" noValidate>
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      {removed.map((id) => <input key={id} type="hidden" name="removeAttachment" value={id} />)}

      <Section step={1} title={th ? "ข้อมูลการประชุม" : "Meeting information"}>
        <Q n={1} label={th ? "ชื่อการประชุม (Meeting Name)" : "Meeting name"} required error={fe.meetingName}>
          <input name="meetingName" defaultValue={initial.meetingName} maxLength={300} className="input" />
        </Q>
        <Q n={2} label={th ? "รูปแบบการประชุม (Meeting Format)" : "Meeting format"} required error={fe.meetingFormatId}>
          <RadioOther name="meetingFormatId" options={options.meetingFormat} defaultValue={initial.meetingFormatId} allowOther={false} otherLabel={other} cols={2} />
        </Q>
        <div className="grid gap-4 md:grid-cols-2">
          <Q n={3} label={th ? "วันที่ประชุม (Meeting Date)" : "Meeting date"} required error={fe.meetingDate}>
            <input type="date" name="meetingDate" value={date} onChange={(e) => setDate(e.target.value)} className="input" />
            {dateWarn && <p className="mt-2 text-xs text-amber-700">⚠ {dateWarn}</p>}
          </Q>
          <Q n={8} label={th ? "จำนวนผู้เข้าร่วมประชุม (คน)" : "Number of participants"} required error={fe.participantsNumber} hint={th ? "ตัวเลขจำนวนเต็มเท่านั้น" : "Whole number only"}>
            <input type="number" name="participantsNumber" min={0} step={1} inputMode="numeric" defaultValue={initial.participantsNumber ?? ""} className="input" />
          </Q>
        </div>
        <Q n={4} label={th ? "ระยะเวลาที่ประชุม (Meeting Duration)" : "Meeting duration"} required error={fe.meetingDurationId}>
          <RadioOther name="meetingDurationId" options={options.meetingDuration} defaultValue={initial.meetingDurationId} allowOther={false} otherLabel={other} cols={3} />
        </Q>
      </Section>

      <Section step={2} title={th ? "ผู้จัดและผู้เข้าร่วม" : "Host & participants"}>
        <Q n={5} label={th ? "ชนิดผู้จัดประชุม (Host Organization Type)" : "Host organization type"} required error={fe.organizerTypeId}>
          <RadioOther name="organizerTypeId" options={options.organizationType} defaultValue={initial.organizerTypeId} defaultOther={o.organizer_type} otherLabel={other} />
        </Q>
        <Q n={6} label={th ? "ผู้จัดประชุม (Host Organization)" : "Host organization"} required error={fe.organizerId} hint={th ? "พิมพ์ค้นหาได้ หากไม่มีในรายการเลือก “อื่น ๆ”" : "Search the list, or choose “Other”"}>
          <input type="hidden" name="organizerId" value={organizer[0] ?? ""} />
          <input type="hidden" name="organizerId_other" value={organizer[0] === "other" ? organizerOther : ""} />
          <MultiSelect single searchable options={orgOptions} value={organizer} onChange={setOrganizer} placeholder={th ? "เลือกผู้จัดประชุม" : "Select host"} lang={th ? "th" : "en"} />
          {organizer[0] === "other" && (
            <input value={organizerOther} onChange={(e) => setOrganizerOther(e.target.value)} className="input mt-2" placeholder={th ? "ชื่อหน่วยงานผู้จัด" : "Host organization name"} />
          )}
        </Q>
        <Q n={7} label={th ? "ผู้เข้าร่วมประชุม (Participants)" : "Participants"} required error={fe.participants} hint={th ? "เลือกได้หลายหน่วยงาน" : "Select all that apply"}>
          <CheckOther
            name="participants"
            options={options.organization}
            defaultValue={initial.participants}
            defaultOther={o.participants}
            otherLabel={other}
            searchable
            extra={{ name: "participantsNotSure", label: th ? "ไม่มั่นใจ (Not sure)" : "Not sure", defaultChecked: initial.participantsNotSure }}
          />
        </Q>
      </Section>

      <Section step={3} title={th ? "เนื้อหาการประชุม" : "Content"}>
        <Q n={9} label={th ? "วัตถุประสงค์ของการประชุม (Meeting Objective)" : "Meeting objective"} required error={fe.objective}>
          <textarea name="objective" rows={4} defaultValue={initial.objective} className="input" />
        </Q>
        <Q n={10} label={th ? "ข้อสรุปของการประชุม (Meeting Conclusion)" : "Meeting conclusion"}>
          <textarea name="conclusion" rows={5} defaultValue={initial.conclusion ?? ""} className="input" />
        </Q>
        {initial.attachments && initial.attachments.length > 0 && (
          <Q label={th ? "ไฟล์แนบที่มีอยู่" : "Existing attachments"}>
            <ul className="grid gap-2 sm:grid-cols-2">
              {initial.attachments.map((a) => {
                const gone = removed.includes(a.id);
                return (
                  <li key={a.id} className={cn("flex items-center gap-2 rounded-xl border px-3 py-2 text-sm", gone ? "border-red-200 bg-red-50 text-red-400 line-through" : "border-slate-200")}>
                    {a.kind === "image" ? <ImagePlus className="h-4 w-4 shrink-0 text-brand-500" /> : <Paperclip className="h-4 w-4 shrink-0 text-brand-500" />}
                    <a href={a.href} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate hover:underline">{a.name}</a>
                    <button type="button" onClick={() => setRemoved((r) => (gone ? r.filter((x) => x !== a.id) : [...r, a.id]))} className="text-slate-400 hover:text-red-600">
                      {gone ? <Undo2 className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </Q>
        )}
        <div className="grid gap-4 md:grid-cols-2">
          <Q n={11} label={th ? "ไฟล์สรุปการประชุม" : "Conclusion files"}>
            <FilePick name="conclusionFiles" multiple accept=".pdf,.docx,.xlsx,.pptx" icon={<FileText className="h-5 w-5" />} label={th ? "เลือกไฟล์" : "Choose files"} hint="PDF, DOCX, XLSX, PPTX ≤ 20 MB" />
          </Q>
          <Q n={12} label={th ? "รูปการประชุม" : "Meeting images"}>
            <FilePick name="images" multiple accept="image/jpeg,image/png,image/webp" icon={<Upload className="h-5 w-5" />} label={th ? "เลือกรูป" : "Choose images"} hint="JPG, PNG, WebP ≤ 10 MB" />
          </Q>
        </div>
      </Section>

      <Section step={4} title={th ? "การจัดหมวด" : "Classification"} desc={th ? "เลือกได้หลายข้อ หากไม่มีในรายการให้ระบุใน “อื่น ๆ”" : "Select all that apply, or specify under “Other”"}>
        <Q n={13} label={th ? "พื้นที่ที่เกี่ยวข้อง (Area)" : "Area"} required error={fe.workArea}>
          <CheckOther name="workArea" options={options.workArea} defaultValue={initial.workArea} defaultOther={o.work_area} otherLabel={other} />
        </Q>
        <Q n={14} label={th ? "กลุ่มเป้าหมาย (Target Group)" : "Target group"} required error={fe.targetGroup}>
          <CheckOther name="targetGroup" options={options.targetGroup} defaultValue={initial.targetGroup} defaultOther={o.target_group} otherLabel={other} />
        </Q>
        <Q n={15} label={th ? "กลุ่มโรค (Disease Group)" : "Disease group"} required error={fe.diseaseGroup}>
          <CheckOther name="diseaseGroup" options={options.diseaseGroup} defaultValue={initial.diseaseGroup} defaultOther={o.disease_group} otherLabel={other} />
        </Q>
        <Q n={16} label={th ? "ขอบเขต (Scope)" : "Scope"} required error={fe.scope}>
          <CheckOther name="scope" options={options.scope} defaultValue={initial.scope} defaultOther={o.scope} otherLabel={other} />
        </Q>
      </Section>

      <Section step={5} title={th ? "หมายเหตุ" : "Remark"}>
        <Q n={17} label={th ? "หมายเหตุ (Remark)" : "Remark"}>
          <textarea name="remark" rows={3} defaultValue={initial.remark ?? ""} className="input" />
        </Q>
      </Section>

      <div className="sticky bottom-0 z-20 -mx-4 border-t border-slate-200 bg-white/90 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
        {state?.error && (
          <div className="mb-3 flex items-center gap-2 text-sm text-red-600">
            <AlertCircle className="h-4 w-4 shrink-0" /> {state.error}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            {staff
              ? th ? "บันทึกโดยเจ้าหน้าที่ — เผยแพร่ทันที" : "Saved by staff — published immediately"
              : th ? "ข้อมูลจะเผยแพร่หลังเจ้าหน้าที่ตรวจสอบ" : "Published after staff review"}
          </p>
          <SubmitButton pending={pending} className="min-w-40 py-3" pendingText={th ? "กำลังบันทึก…" : "Saving…"}>
            {initial.id ? (th ? "บันทึกการแก้ไข" : "Save changes") : th ? "ส่งข้อมูลการประชุม" : "Submit meeting"}
          </SubmitButton>
        </div>
      </div>
    </form>
  );
}
