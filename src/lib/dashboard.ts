import "server-only";
import { prisma } from "./prisma";
import { contactWhere, meetingWhere, type Filters } from "./filters";
import { getLookups } from "./lookups";
import { nm, type Lang } from "./utils";

type Count = { id: number; n: number };
const toMap = (rows: Count[]) => new Map(rows.map((r) => [r.id, r.n]));

function series<T extends { id: number; nameEn: string; nameTh: string | null }>(
  list: T[],
  counts: Map<number, number>,
  lang: Lang,
  color?: (x: T) => string | undefined,
  keepZero = false,
) {
  return list
    .map((x) => ({ name: nm(x, lang), value: counts.get(x.id) ?? 0, color: color?.(x), id: x.id }))
    .filter((d) => keepZero || d.value > 0)
    .sort((a, b) => b.value - a.value);
}

export const COUNTRY_COLOR = { Thailand: "var(--viz-thailand)", Myanmar: "var(--viz-myanmar)" } as const;

export async function meetingDashboard(f: Filters, lang: Lang) {
  const lk = await getLookups();
  const meetings = await prisma.meeting.findMany({
    where: meetingWhere(f),
    select: { id: true, meetingDate: true, participantsNumber: true, meetingFormatId: true, organizerId: true, organizerOther: true },
  });
  const ids = meetings.map((m) => m.id);
  const inIds = { meetingId: { in: ids } };
  const [wa, tg, dg, sc] = await Promise.all([
    prisma.meetingWorkArea.groupBy({ by: ["workAreaId"], where: inIds, _count: true }),
    prisma.meetingTargetGroup.groupBy({ by: ["targetGroupId"], where: inIds, _count: true }),
    prisma.meetingDiseaseGroup.groupBy({ by: ["diseaseGroupId"], where: inIds, _count: true }),
    prisma.meetingScope.groupBy({ by: ["scopeId"], where: inIds, _count: true }),
  ]);

  const years = new Map<number, { n: number; p: number }>();
  const fmt = new Map<number, number>();
  const org = new Map<number, number>();
  let participants = 0;
  const organizers = new Set<string>();
  for (const m of meetings) {
    const y = m.meetingDate.getUTCFullYear();
    const e = years.get(y) ?? { n: 0, p: 0 };
    e.n++;
    e.p += m.participantsNumber ?? 0;
    years.set(y, e);
    fmt.set(m.meetingFormatId, (fmt.get(m.meetingFormatId) ?? 0) + 1);
    if (m.organizerId) org.set(m.organizerId, (org.get(m.organizerId) ?? 0) + 1);
    participants += m.participantsNumber ?? 0;
    if (m.organizerId) organizers.add(`o${m.organizerId}`);
    else if (m.organizerOther) organizers.add(m.organizerOther.toLowerCase());
  }
  const yearKeys = [...years.keys()].sort((a, b) => a - b);
  const yLabel = (y: number) => String(lang === "th" ? y + 543 : y);
  const areaMap = toMap(wa.map((r) => ({ id: r.workAreaId, n: r._count })));

  return {
    total: meetings.length,
    participants,
    organizers: organizers.size,
    areas: areaMap.size,
    perYear: yearKeys.map((y) => ({ name: yLabel(y), value: years.get(y)!.n })),
    participantsPerYear: yearKeys.map((y) => ({ name: yLabel(y), value: years.get(y)!.p })),
    format: series(lk.meetingFormat, fmt, lang),
    workArea: series(lk.workArea, areaMap, lang, (x) => COUNTRY_COLOR[x.country]),
    targetGroup: series(lk.targetGroup, toMap(tg.map((r) => ({ id: r.targetGroupId, n: r._count }))), lang),
    diseaseGroup: series(lk.diseaseGroup, toMap(dg.map((r) => ({ id: r.diseaseGroupId, n: r._count }))), lang),
    scope: series(lk.scope, toMap(sc.map((r) => ({ id: r.scopeId, n: r._count }))), lang),
    topOrganizers: series(lk.organization, org, lang).slice(0, 10),
    ids,
  };
}

export async function networkDashboard(f: Filters, lang: Lang) {
  const lk = await getLookups();
  const contacts = await prisma.contact.findMany({
    where: contactWhere(f),
    select: { id: true, nameEn: true, nameTh: true, abbrEn: true, latitude: true, longitude: true, organizationTypeId: true },
    orderBy: { nameEn: "asc" },
  });
  const ids = contacts.map((c) => c.id);
  const inIds = { contactId: { in: ids } };
  const [wa, tg, dg, sc, tp] = await Promise.all([
    prisma.contactWorkArea.groupBy({ by: ["workAreaId"], where: inIds, _count: true }),
    prisma.contactTargetGroup.groupBy({ by: ["targetGroupId"], where: inIds, _count: true }),
    prisma.contactDiseaseGroup.groupBy({ by: ["diseaseGroupId"], where: inIds, _count: true }),
    prisma.contactScope.groupBy({ by: ["scopeId"], where: inIds, _count: true }),
    prisma.contactTopic.groupBy({ by: ["topicCollaborationId"], where: inIds, _count: true }),
  ]);
  const typeCount = new Map<number, number>();
  for (const c of contacts) typeCount.set(c.organizationTypeId, (typeCount.get(c.organizationTypeId) ?? 0) + 1);
  const typeById = new Map(lk.organizationType.map((t) => [t.id, t]));

  const points = contacts
    .filter((c) => c.latitude != null && c.longitude != null)
    .map((c) => {
      const t = typeById.get(c.organizationTypeId);
      return {
        id: c.id,
        lat: Number(c.latitude),
        lng: Number(c.longitude),
        title: lang === "th" ? c.nameTh || c.nameEn : c.nameEn,
        subtitle: t ? nm(t, lang) : undefined,
        color: t?.mapColor ?? "#0891b2",
        href: `/network/${c.id}`,
      };
    });

  return {
    total: contacts.length,
    byType: lk.organizationType.map((t) => ({ id: t.id, name: nm(t, lang), value: typeCount.get(t.id) ?? 0, color: t.mapColor ?? "#94a3b8" })),
    points,
    noLocation: contacts.length - points.length,
    workArea: series(lk.workArea, toMap(wa.map((r) => ({ id: r.workAreaId, n: r._count }))), lang, (x) => COUNTRY_COLOR[x.country]),
    targetGroup: series(lk.targetGroup, toMap(tg.map((r) => ({ id: r.targetGroupId, n: r._count }))), lang),
    diseaseGroup: series(lk.diseaseGroup, toMap(dg.map((r) => ({ id: r.diseaseGroupId, n: r._count }))), lang),
    scope: series(lk.scope, toMap(sc.map((r) => ({ id: r.scopeId, n: r._count }))), lang),
    topic: series(lk.topicCollaboration, toMap(tp.map((r) => ({ id: r.topicCollaborationId, n: r._count }))), lang),
    ids,
  };
}
