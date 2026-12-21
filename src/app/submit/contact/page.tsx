import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { isStaff, requireUser } from "@/lib/auth";
import { getLookups } from "@/lib/lookups";
import { toOpts } from "@/lib/form-options";
import { PageHeader } from "@/components/ui";
import ContactForm, { type ContactInitial } from "@/components/form/ContactForm";

export const metadata: Metadata = { title: "ลงทะเบียนหน่วยงาน" };

export default async function SubmitContactPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser(`/submit/contact${sp.id ? `?id=${sp.id}` : ""}`);
  const [{ lang, t }, lk] = await Promise.all([getT(), getLookups()]);
  const staff = isStaff(user);
  const th = lang === "th";

  let initial: ContactInitial = {};
  if (sp.id) {
    const c = await prisma.contact.findUnique({
      where: { id: parseInt(sp.id, 10) || 0 },
      include: { persons: true, inviteMechanisms: true, workAreas: true, targetGroups: true, diseaseGroups: true, scopes: true, topics: true, organizationType: true },
    });
    if (!c || c.deletedAt) notFound();
    if (!staff && c.createdById !== user.id) notFound();
    const other = { ...((c.otherAnswers ?? {}) as Record<string, string>) };
    initial = {
      id: c.id,
      nameTh: c.nameTh,
      abbrTh: c.abbrTh,
      nameEn: c.nameEn,
      abbrEn: c.abbrEn,
      // ชนิด "อื่น ๆ" แสดงเป็นตัวเลือก other + ข้อความ
      organizationTypeId: c.organizationType.isOther ? undefined : c.organizationTypeId,
      address: c.address,
      phone: c.phone,
      email: c.email,
      website: c.website,
      latitude: c.latitude != null ? Number(c.latitude) : null,
      longitude: c.longitude != null ? Number(c.longitude) : null,
      roleDetail: c.roleDetail,
      wantGovHelp: c.wantGovHelp,
      wantToSupportGov: c.wantToSupportGov,
      primary: c.persons.find((p) => p.role === "primary"),
      secondary: c.persons.find((p) => p.role === "secondary"),
      inviteMechanism: c.inviteMechanisms.map((x) => x.inviteMechanismId),
      workArea: c.workAreas.map((x) => x.workAreaId),
      targetGroup: c.targetGroups.map((x) => x.targetGroupId),
      diseaseGroup: c.diseaseGroups.map((x) => x.diseaseGroupId),
      scope: c.scopes.map((x) => x.scopeId),
      topic: c.topics.map((x) => x.topicCollaborationId),
      other: c.organizationType.isOther && !other.organization_type ? { ...other, organization_type: th ? "อื่น ๆ" : "Other" } : other,
    };
  }

  const options = {
    organizationType: toOpts(lk.organizationType.filter((x) => !x.isOther), lang, [initial.organizationTypeId]),
    inviteMechanism: toOpts(lk.inviteMechanism, lang, initial.inviteMechanism),
    workArea: toOpts(lk.workArea, lang, initial.workArea, (x) => (x.country === "Thailand" ? (th ? "ประเทศไทย" : "Thailand") : th ? "เมียนมา" : "Myanmar")),
    targetGroup: toOpts(lk.targetGroup, lang, initial.targetGroup),
    diseaseGroup: toOpts(lk.diseaseGroup, lang, initial.diseaseGroup),
    scope: toOpts(lk.scope, lang, initial.scope),
    topicCollaboration: toOpts(lk.topicCollaboration, lang, initial.topic),
  };

  return (
    <>
      <PageHeader
        eyebrow="Form · Border Health Network"
        title={initial.id ? (th ? "แก้ไขข้อมูลหน่วยงาน" : "Edit organization") : t.nav.submitContact}
        subtitle={th ? "แบบฟอร์มข้อมูลหน่วยงานในเครือข่ายสาธารณสุขชายแดน — 1 หน่วยงาน = 1 โปรไฟล์" : "Border health network organization form — one profile per organization"}
        actions={
          <Link href={initial.id ? `/network/${initial.id}` : "/network"} className="btn btn-ghost">
            <ArrowLeft className="h-4 w-4" /> {t.common.back}
          </Link>
        }
      />
      <div className="container-page mt-8 max-w-4xl">
        <ContactForm options={options} initial={initial} th={th} staff={staff} />
      </div>
    </>
  );
}
