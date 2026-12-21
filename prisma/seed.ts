// สร้าง/อัปเดตตารางตัวเลือก (ข้อ 6) และบัญชีผู้ดูแลระบบเริ่มต้น
// ใช้: npm run db:seed
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { createPrisma } from "./client";
import * as M from "./master-data";

export async function seedLookups(prisma: PrismaClient) {
  const simple = async (
    model: { upsert: (args: never) => Promise<unknown> },
    list: M.Opt[],
  ) => {
    for (const [i, o] of list.entries()) {
      await model.upsert({
        where: { nameEn: o.en },
        update: {},
        create: { nameEn: o.en, nameTh: o.th || null, sortOrder: i + 1 },
      } as never);
    }
  };
  await simple(prisma.meetingFormat, M.MEETING_FORMAT);
  await simple(prisma.meetingDuration, M.MEETING_DURATION);
  await simple(prisma.targetGroup, M.TARGET_GROUP);
  await simple(prisma.diseaseGroup, M.DISEASE_GROUP);
  await simple(prisma.scope, M.SCOPE);
  await simple(prisma.topicCollaboration, M.TOPIC_COLLABORATION);
  await simple(prisma.inviteMechanism, M.INVITE_MECHANISM);

  for (const [i, o] of M.WORK_AREA.entries()) {
    await prisma.workArea.upsert({
      where: { nameEn: o.en },
      update: {},
      create: { nameEn: o.en, nameTh: o.th, country: o.country, sortOrder: i + 1 },
    });
  }
  for (const [i, o] of M.ORGANIZATION_TYPE.entries()) {
    await prisma.organizationType.upsert({
      where: { nameEn: o.en },
      update: {},
      create: { nameEn: o.en, nameTh: o.th, mapColor: o.color, isOther: !!o.isOther, sortOrder: i + 1 },
    });
  }
  const types = await prisma.organizationType.findMany();
  for (const [i, o] of M.ORGANIZATION.entries()) {
    await prisma.organization.upsert({
      where: { nameEn: o.en },
      update: {},
      create: {
        nameEn: o.en,
        nameTh: o.th || null,
        organizationTypeId: types.find((t) => t.nameEn === o.type)?.id,
        sortOrder: i + 1,
      },
    });
  }
}

async function main() {
  const prisma = createPrisma(2);
  try {
    await seedLookups(prisma);
    console.log("✔ ตารางตัวเลือกพร้อมใช้งาน");

    const username = process.env.ADMIN_USERNAME;
    const password = process.env.ADMIN_PASSWORD;
    if (username && password) {
      const exists = await prisma.user.findUnique({ where: { username } });
      if (!exists) {
        await prisma.user.create({
          data: {
            username,
            email: `${username}@localhost`,
            displayName: "ผู้ดูแลระบบ",
            passwordHash: await bcrypt.hash(password, 12),
            role: "admin",
          },
        });
        console.log(`✔ สร้างผู้ดูแลระบบ "${username}" แล้ว — เปลี่ยนรหัสผ่านหลังเข้าสู่ระบบครั้งแรก`);
      } else {
        console.log(`• มีผู้ใช้ "${username}" อยู่แล้ว (ไม่เปลี่ยนแปลง)`);
      }
    } else {
      console.log("• ไม่ได้ตั้ง ADMIN_USERNAME / ADMIN_PASSWORD ใน .env — ข้ามการสร้างผู้ดูแลระบบ");
    }
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1]?.endsWith("seed.ts")) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
