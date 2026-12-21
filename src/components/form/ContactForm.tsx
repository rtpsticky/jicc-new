"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertCircle, Crosshair, Lock, X } from "lucide-react";
import { saveContact } from "@/app/actions/records";
import SubmitButton from "@/components/SubmitButton";
import { MapPicker } from "@/components/MapViewLazy";
import { CheckOther, Q, RadioOther, Section, type Opt } from "./fields";
import { useKeepForm } from "./useKeepForm";

export type ContactFormOptions = {
  organizationType: Opt[];
  inviteMechanism: Opt[];
  workArea: Opt[];
  targetGroup: Opt[];
  diseaseGroup: Opt[];
  scope: Opt[];
  topicCollaboration: Opt[];
};

type Person = { nameTh?: string | null; nameEn?: string | null; phone?: string | null; email?: string | null; lineId?: string | null };
export type ContactInitial = {
  id?: number;
  nameTh?: string | null;
  abbrTh?: string | null;
  nameEn?: string;
  abbrEn?: string | null;
  organizationTypeId?: number;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  roleDetail?: string | null;
  wantGovHelp?: string | null;
  wantToSupportGov?: string | null;
  primary?: Person;
  secondary?: Person;
  inviteMechanism?: number[];
  workArea?: number[];
  targetGroup?: number[];
  diseaseGroup?: number[];
  scope?: number[];
  topic?: number[];
  other?: Record<string, string>;
};

function PersonFields({ p, prefix, title, required, th, error }: { p?: Person; prefix: "p" | "s"; title: string; required?: boolean; th: boolean; error?: string }) {
  return (
    <Q label={title} required={required} error={error} hint={required ? (th ? "ชื่ออย่างน้อย 1 ภาษา และเบอร์โทรหรืออีเมลอย่างน้อย 1 ช่องทาง" : "At least one name and one phone or email") : undefined}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label">{th ? "ชื่อ–นามสกุล (ไทย)" : "Full name (Thai)"}</label><input name={`${prefix}_nameTh`} defaultValue={p?.nameTh ?? ""} className="input" /></div>
        <div><label className="label">{th ? "ชื่อ–นามสกุล (อังกฤษ)" : "Full name (English)"}</label><input name={`${prefix}_nameEn`} defaultValue={p?.nameEn ?? ""} className="input" /></div>
        <div><label className="label">{th ? "เบอร์โทรศัพท์" : "Phone"}</label><input name={`${prefix}_phone`} defaultValue={p?.phone ?? ""} className="input" inputMode="tel" /></div>
        <div><label className="label">Email</label><input name={`${prefix}_email`} type="email" defaultValue={p?.email ?? ""} className="input" /></div>
        <div><label className="label">Line ID</label><input name={`${prefix}_lineId`} defaultValue={p?.lineId ?? ""} className="input" /></div>
      </div>
    </Q>
  );
}

export default function ContactForm({ options, initial = {}, th, staff }: { options: ContactFormOptions; initial?: ContactInitial; th: boolean; staff: boolean }) {
  const { state, onSubmit, pending } = useKeepForm(saveContact, undefined);
  const fe = state?.fieldErrors ?? {};
  const o = initial.other ?? {};
  const other = th ? "อื่น ๆ (โปรดระบุ)" : "Other (please specify)";
  const [lat, setLat] = useState<string>(initial.latitude != null ? String(initial.latitude) : "");
  const [lng, setLng] = useState<string>(initial.longitude != null ? String(initial.longitude) : "");
  const [showMap, setShowMap] = useState(initial.latitude != null);
  const [dupOk, setDupOk] = useState(false);

  return (
    <form onSubmit={onSubmit} className="space-y-10" noValidate>
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="dupOk" value={dupOk ? "1" : ""} />

      <Section step={1} title={th ? "ข้อมูลหน่วยงาน" : "Organization"}>
        <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
          <Q n="A1" label={th ? "ชื่อหน่วยงานเป็นภาษาไทย" : "Organization name (Thai)"}>
            <input name="nameTh" defaultValue={initial.nameTh ?? ""} className="input" />
          </Q>
          <Q n="A2" label={th ? "ชื่อย่อภาษาไทย" : "Abbreviation (Thai)"}>
            <input name="abbrTh" defaultValue={initial.abbrTh ?? ""} className="input" />
          </Q>
          <Q n="A3" label={th ? "ชื่อหน่วยงานเป็นภาษาอังกฤษ" : "Organization name (English)"} required error={fe.nameEn}>
            <input name="nameEn" defaultValue={initial.nameEn ?? ""} className="input" onChange={() => setDupOk(false)} />
            {state?.duplicate && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                {th ? "มีหน่วยงานนี้ในระบบแล้ว:" : "Already in the system:"}{" "}
                <Link href={`/network/${state.duplicate.id}`} target="_blank" className="font-medium underline">{state.duplicate.name}</Link>
                <label className="mt-2 flex items-center gap-2">
                  <input type="checkbox" checked={dupOk} onChange={(e) => setDupOk(e.target.checked)} className="h-4 w-4 accent-brand-600" />
                  {th ? "เป็นคนละหน่วยงาน — บันทึกต่อ" : "It is a different organization — save anyway"}
                </label>
              </div>
            )}
          </Q>
          <Q n="A4" label={th ? "ชื่อย่อภาษาอังกฤษ" : "Abbreviation (English)"}>
            <input name="abbrEn" defaultValue={initial.abbrEn ?? ""} className="input" />
          </Q>
        </div>
        <Q n="A5" label={th ? "ชนิดของหน่วยงาน" : "Organization type"} required error={fe.organizationTypeId}>
          <RadioOther name="organizationTypeId" options={options.organizationType} defaultValue={initial.organizationTypeId} defaultOther={o.organization_type} otherLabel={other} />
        </Q>
        <Q n="A6" label={th ? "ที่อยู่" : "Address"} required error={fe.address}>
          <textarea name="address" rows={3} defaultValue={initial.address ?? ""} className="input" />
        </Q>
        <Q n="A7" label={th ? "ตำแหน่งบนแผนที่" : "Map location"} error={fe.location} hint={th ? "คลิกบนแผนที่เพื่อปักหมุด หรือกรอกละติจูด/ลองจิจูด — ใช้แสดงบนแดชบอร์ดเครือข่าย" : "Click the map to drop a pin or type coordinates — shown on the network dashboard"}>
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <input name="latitude" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="Latitude เช่น 16.7134" className="input" inputMode="decimal" />
            <input name="longitude" value={lng} onChange={(e) => setLng(e.target.value)} placeholder="Longitude เช่น 98.5745" className="input" inputMode="decimal" />
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowMap((s) => !s)} className="btn btn-secondary">
                <Crosshair className="h-4 w-4" /> {th ? "แผนที่" : "Map"}
              </button>
              {(lat || lng) && (
                <button type="button" onClick={() => { setLat(""); setLng(""); }} className="btn btn-ghost px-2.5" aria-label="clear">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
          {showMap && (
            <div className="mt-3 h-72 overflow-hidden rounded-xl border border-slate-200">
              <MapPicker
                lat={lat && Number.isFinite(+lat) ? +lat : null}
                lng={lng && Number.isFinite(+lng) ? +lng : null}
                onPick={(a, b) => { setLat(String(a)); setLng(String(b)); }}
              />
            </div>
          )}
        </Q>
        <div className="grid gap-4 md:grid-cols-3">
          <Q n="A8" label={th ? "เบอร์โทรศัพท์ของหน่วยงาน" : "Phone"}>
            <input name="phone" defaultValue={initial.phone ?? ""} className="input" inputMode="tel" />
          </Q>
          <Q n="A9" label={th ? "Email ของหน่วยงาน" : "Email"} error={fe.email}>
            <input name="email" type="email" defaultValue={initial.email ?? ""} className="input" />
          </Q>
          <Q n="A10" label={th ? "Website ของหน่วยงาน" : "Website"}>
            <input name="website" defaultValue={initial.website ?? ""} className="input" placeholder="https://" />
          </Q>
        </div>
        <Q n="A11" label={th ? "กระบวนการการเชิญประชุม" : "Mechanism of invitation for meetings"} required error={fe.inviteMechanism}>
          <CheckOther name="inviteMechanism" options={options.inviteMechanism} defaultValue={initial.inviteMechanism} defaultOther={o.invite_mechanism} otherLabel={other} />
        </Q>
      </Section>

      <Section step={2} title={th ? "ผู้ประสานงาน" : "Coordinators"} desc={th ? "ข้อมูลส่วนบุคคล — ไม่เปิดเผยต่อสาธารณะ" : "Personal data — never shown publicly"}>
        <div className="flex items-start gap-3 rounded-xl border border-brand-100 bg-brand-50/60 p-4 text-sm text-brand-900">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          {th
            ? "ข้อมูลผู้ประสานงานเก็บเพื่อการประสานงานด้านสาธารณสุขชายแดนเท่านั้น แสดงเฉพาะเจ้าหน้าที่ที่เข้าสู่ระบบ ตาม พ.ร.บ.คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562"
            : "Coordinator data is collected only for border health coordination and is visible only to signed-in staff (Thailand PDPA 2019)."}
        </div>
        <PersonFields p={initial.primary} prefix="p" title={th ? "ผู้ประสานงานหลัก" : "Primary coordinator"} required th={th} error={fe.primary} />
        <PersonFields p={initial.secondary} prefix="s" title={th ? "ผู้ประสานงานรอง (ถ้ามี)" : "Secondary coordinator (optional)"} th={th} error={fe.secondary} />
      </Section>

      <Section step={3} title={th ? "พื้นที่และกลุ่มงาน" : "Areas & focus"}>
        <Q n="C1" label={th ? "พื้นที่ในการทำงาน (Work Area)" : "Work area"} required error={fe.workArea}>
          <CheckOther name="workArea" options={options.workArea} defaultValue={initial.workArea} defaultOther={o.work_area} otherLabel={other} />
        </Q>
        <Q n="C2" label={th ? "กลุ่มเป้าหมาย (Target Group)" : "Target group"} required error={fe.targetGroup}>
          <CheckOther name="targetGroup" options={options.targetGroup} defaultValue={initial.targetGroup} defaultOther={o.target_group} otherLabel={other} />
        </Q>
        <Q n="C3" label={th ? "กลุ่มโรค (Disease Group)" : "Disease group"} required error={fe.diseaseGroup}>
          <CheckOther name="diseaseGroup" options={options.diseaseGroup} defaultValue={initial.diseaseGroup} defaultOther={o.disease_group} otherLabel={other} />
        </Q>
        <Q n="C4" label={th ? "หน้าที่และความรับผิดชอบ (Roles & Responsibilities)" : "Roles & responsibilities"} required error={fe.scope}>
          <CheckOther name="scope" options={options.scope} defaultValue={initial.scope} defaultOther={o.scope} otherLabel={other} />
        </Q>
        <Q n="C5" label={th ? "โปรดระบุข้อมูลเพิ่มเติมว่าหน่วยงานของท่านทำงานอะไร" : "Tell us more about your organization's roles & responsibilities"}>
          <textarea name="roleDetail" rows={6} defaultValue={initial.roleDetail ?? ""} className="input" />
        </Q>
      </Section>

      <Section step={4} title={th ? "ความร่วมมือ" : "Collaboration"}>
        <Q n="D1" label={th ? "ประเด็นสำหรับการทำงานร่วมกัน (Topic for Collaboration)" : "Topic for collaboration"} required error={fe.topic}>
          <CheckOther name="topic" options={options.topicCollaboration} defaultValue={initial.topic} defaultOther={o.topic} otherLabel={other} />
        </Q>
        <Q n="D2" label={th ? "อยากให้หน่วยงานภาครัฐช่วยในประเด็นใดบ้าง" : "Which areas do you want government agencies to support?"}>
          <textarea name="wantGovHelp" rows={4} defaultValue={initial.wantGovHelp ?? ""} className="input" />
        </Q>
        <Q n="D3" label={th ? "อยากช่วยเหลือหน่วยงานภาครัฐในประเด็นใดบ้าง" : "Which areas do you want to support government agencies?"}>
          <textarea name="wantToSupportGov" rows={4} defaultValue={initial.wantToSupportGov ?? ""} className="input" />
        </Q>
      </Section>

      <div data-form-error className="sticky bottom-0 z-20 -mx-4 border-t border-slate-200 bg-white/90 px-4 py-4 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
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
            {initial.id ? (th ? "บันทึกการแก้ไข" : "Save changes") : th ? "ส่งข้อมูลหน่วยงาน" : "Submit organization"}
          </SubmitButton>
        </div>
      </div>
    </form>
  );
}
