import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { isStaff, requireUser } from "@/lib/auth";
import { getLookups } from "@/lib/lookups";
import { toOpts } from "@/lib/form-options";
import { attachmentHref } from "@/lib/queries";
import { PageHeader } from "@/components/ui";
import MeetingForm, { type MeetingInitial } from "@/components/form/MeetingForm";

export const metadata: Metadata = { title: "บันทึกการประชุม" };

export default async function SubmitMeetingPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser(`/submit/meeting${sp.id ? `?id=${sp.id}` : ""}`);
  const [{ lang, t }, lk] = await Promise.all([getT(), getLookups()]);
  const staff = isStaff(user);
  const th = lang === "th";

  let initial: MeetingInitial = {};
  if (sp.id) {
    const m = await prisma.meeting.findUnique({
      where: { id: parseInt(sp.id, 10) || 0 },
      include: { participants: true, workAreas: true, targetGroups: true, diseaseGroups: true, scopes: true, attachments: { orderBy: { id: "asc" } } },
    });
    if (!m || m.deletedAt) notFound();
    if (!staff && (m.createdById !== user.id || m.status === "approved")) notFound();
    initial = {
      id: m.id,
      meetingName: m.meetingName,
      meetingDate: m.meetingDate.toISOString().slice(0, 10),
      meetingFormatId: m.meetingFormatId,
      meetingDurationId: m.meetingDurationId,
      organizerTypeId: m.organizerTypeId,
      organizerId: m.organizerId,
      organizerOther: m.organizerOther,
      participants: m.participants.map((x) => x.organizationId),
      participantsNotSure: m.participantsNotSure,
      participantsNumber: m.participantsNumber,
      objective: m.objective,
      conclusion: m.conclusion,
      remark: m.remark,
      workArea: m.workAreas.map((x) => x.workAreaId),
      targetGroup: m.targetGroups.map((x) => x.targetGroupId),
      diseaseGroup: m.diseaseGroups.map((x) => x.diseaseGroupId),
      scope: m.scopes.map((x) => x.scopeId),
      other: (m.otherAnswers ?? {}) as Record<string, string>,
      attachments: m.attachments.map((a, i) => ({
        id: a.id,
        kind: a.kind,
        name: a.storageKey ? (a.originalName ?? `file ${i + 1}`) : `Google Drive (${a.kind === "image" ? (th ? "รูป" : "image") : th ? "ไฟล์" : "file"} ${i + 1})`,
        href: attachmentHref(a),
      })),
    };
  }

  const typeName = new Map(lk.organizationType.map((x) => [x.id, th ? x.nameTh || x.nameEn : x.nameEn]));
  const options = {
    meetingFormat: toOpts(lk.meetingFormat, lang, [initial.meetingFormatId]),
    meetingDuration: toOpts(lk.meetingDuration, lang, [initial.meetingDurationId]),
    organizationType: toOpts(lk.organizationType.filter((x) => !x.isOther), lang, [initial.organizerTypeId]),
    organization: toOpts(lk.organization, lang, [initial.organizerId, ...(initial.participants ?? [])], (x) =>
      x.organizationTypeId ? typeName.get(x.organizationTypeId) : undefined,
    ).sort((a, b) => (a.group ?? "").localeCompare(b.group ?? "") || 0),
    workArea: toOpts(lk.workArea, lang, initial.workArea, (x) => (x.country === "Thailand" ? (th ? "ประเทศไทย" : "Thailand") : th ? "เมียนมา" : "Myanmar")),
    targetGroup: toOpts(lk.targetGroup, lang, initial.targetGroup),
    diseaseGroup: toOpts(lk.diseaseGroup, lang, initial.diseaseGroup),
    scope: toOpts(lk.scope, lang, initial.scope),
  };
  // จัดกลุ่มรายชื่อหน่วยงานตามลำดับชนิดหน่วยงาน
  const typeOrder = lk.organizationType.map((x) => (th ? x.nameTh || x.nameEn : x.nameEn));
  options.organization.sort((a, b) => typeOrder.indexOf(a.group ?? "") - typeOrder.indexOf(b.group ?? ""));

  return (
    <>
      <PageHeader
        eyebrow="Form · Border Health Meeting"
        title={initial.id ? (th ? "แก้ไขข้อมูลการประชุม" : "Edit meeting") : t.nav.submitMeeting}
        subtitle={th ? "แบบฟอร์มบันทึกข้อมูลการประชุมด้านสาธารณสุขชายแดน — ช่องที่มี * จำเป็นต้องกรอก" : "Border health meeting form — fields marked * are required"}
        actions={
          <Link href={initial.id ? `/meetings/${initial.id}` : "/meetings"} className="btn btn-ghost">
            <ArrowLeft className="h-4 w-4" /> {t.common.back}
          </Link>
        }
      />
      <div className="container-page mt-8 max-w-4xl">
        <MeetingForm options={options} initial={initial} th={th} staff={staff} />
      </div>
    </>
  );
}
