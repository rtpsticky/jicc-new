import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getT } from "@/lib/i18n";
import { requireRole } from "@/lib/auth";
import { isLookupTable, LOOKUP_TABLES, type LookupTable } from "@/lib/lookups";
import AdminTitle from "../../AdminTitle";
import LookupEditor, { type Row } from "./LookupEditor";

export const metadata: Metadata = { title: "แก้ไขตัวเลือก" };

const order = [{ sortOrder: "asc" as const }, { id: "asc" as const }];

async function loadRows(table: LookupTable): Promise<Row[]> {
  const base = (r: { id: number; nameEn: string; nameTh: string | null; isActive: boolean }, usage: number) => ({ id: r.id, nameEn: r.nameEn, nameTh: r.nameTh, isActive: r.isActive, usage });
  switch (table) {
    case "meetingFormat":
      return (await prisma.meetingFormat.findMany({ orderBy: order, include: { _count: { select: { meetings: true } } } })).map((r) => base(r, r._count.meetings));
    case "meetingDuration":
      return (await prisma.meetingDuration.findMany({ orderBy: order, include: { _count: { select: { meetings: true } } } })).map((r) => base(r, r._count.meetings));
    case "organizationType":
      return (await prisma.organizationType.findMany({ orderBy: order, include: { _count: { select: { meetings: true, contacts: true, organizations: true } } } })).map((r) => ({
        ...base(r, r._count.meetings + r._count.contacts + r._count.organizations),
        mapColor: r.mapColor,
      }));
    case "organization":
      return (await prisma.organization.findMany({ orderBy: order, include: { _count: { select: { meetingsOrganized: true, meetingsJoined: true } } } })).map((r) => ({
        ...base(r, r._count.meetingsOrganized + r._count.meetingsJoined),
        organizationTypeId: r.organizationTypeId,
        contactId: r.contactId,
      }));
    case "workArea":
      return (await prisma.workArea.findMany({ orderBy: order, include: { _count: { select: { meetings: true, contacts: true } } } })).map((r) => ({ ...base(r, r._count.meetings + r._count.contacts), country: r.country }));
    case "targetGroup":
      return (await prisma.targetGroup.findMany({ orderBy: order, include: { _count: { select: { meetings: true, contacts: true } } } })).map((r) => base(r, r._count.meetings + r._count.contacts));
    case "diseaseGroup":
      return (await prisma.diseaseGroup.findMany({ orderBy: order, include: { _count: { select: { meetings: true, contacts: true } } } })).map((r) => base(r, r._count.meetings + r._count.contacts));
    case "scope":
      return (await prisma.scope.findMany({ orderBy: order, include: { _count: { select: { meetings: true, contacts: true } } } })).map((r) => base(r, r._count.meetings + r._count.contacts));
    case "topicCollaboration":
      return (await prisma.topicCollaboration.findMany({ orderBy: order, include: { _count: { select: { contacts: true } } } })).map((r) => base(r, r._count.contacts));
    case "inviteMechanism":
      return (await prisma.inviteMechanism.findMany({ orderBy: order, include: { _count: { select: { contacts: true } } } })).map((r) => base(r, r._count.contacts));
  }
}

export default async function LookupTablePage({ params }: { params: Promise<{ table: string }> }) {
  await requireRole("admin");
  const { table } = await params;
  if (!isLookupTable(table)) notFound();
  const [{ lang }, rows, types, contacts] = await Promise.all([
    getT(),
    loadRows(table),
    prisma.organizationType.findMany({ orderBy: order }),
    table === "organization" ? prisma.contact.findMany({ where: { deletedAt: null }, orderBy: { nameEn: "asc" }, select: { id: true, nameEn: true } }) : [],
  ]);
  const th = lang === "th";
  return (
    <>
      <Link href="/admin/lookups" className="mb-3 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-700"><ArrowLeft className="h-4 w-4" />{th ? "รายการตัวเลือก" : "Option lists"}</Link>
      <AdminTitle
        title={th ? LOOKUP_TABLES[table].th : LOOKUP_TABLES[table].en}
        subtitle={th ? "ตัวเลขด้านขวา = จำนวนครั้งที่ถูกใช้ · ลบได้เฉพาะตัวเลือกที่ยังไม่ถูกใช้" : "Number = times used · Only unused options can be deleted"}
      />
      <LookupEditor
        table={table}
        rows={rows}
        th={th}
        types={types.map((t) => ({ id: t.id, name: th ? t.nameTh || t.nameEn : t.nameEn }))}
        contacts={contacts.map((c) => ({ id: c.id, name: c.nameEn }))}
      />
    </>
  );
}
