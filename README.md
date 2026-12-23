# JICC Border Health

ระบบฐานข้อมูลความร่วมมือด้านสาธารณสุขชายแดนไทย–เมียนมา ใช้แทน Google Forms 2 ชุด ได้แก่ การประชุม และ เครือข่ายหน่วยงาน
รายละเอียดความต้องการอยู่ใน [JICC-new-system.md](JICC-new-system.md)

**เทคโนโลยี** Next.js 16 (App Router) · Prisma 6 · PostgreSQL · Tailwind CSS 4 · ฟอนต์ Kanit · Recharts · Leaflet

## ติดตั้ง

```bash
npm install
cp .env.example .env          # แล้วใส่ DATABASE_URL และ ADMIN_USERNAME / ADMIN_PASSWORD
npm run db:push               # สร้างตารางตาม prisma/schema.prisma
npm run db:seed               # สร้างรายการตัวเลือก (ข้อ 6) และบัญชีผู้ดูแลระบบเริ่มต้น
npm run db:import -- "Form2_JICC_Border Health Meeting.xlsx" "JICC_Contact Information.xlsx"
npm run dev                   # http://localhost:3000/jicc-meeting
```

ถ้าต้องการนำเข้าใหม่ทั้งหมด ให้ใส่ `--force` ต่อท้ายคำสั่ง `db:import` คำสั่งนี้จะลบการประชุมและหน่วยงานเดิมก่อนนำเข้า
หลังนำเข้าเสร็จ สคริปต์จะพิมพ์ "รายการที่ควรตรวจ" ออกมา เช่น วันที่ประชุมที่น่าสงสัย และหน่วยงานที่ส่งข้อมูลซ้ำ

### ตัวแปรใน `.env`
| ตัวแปร | ความหมาย |
|---|---|
| `DATABASE_URL` | การเชื่อมต่อ PostgreSQL |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | บัญชีผู้ดูแลระบบที่สร้างตอนรัน `db:seed` (ถ้ามีบัญชีนี้อยู่แล้วจะไม่สร้างซ้ำ) |
| `UPLOAD_DIR` | โฟลเดอร์เก็บไฟล์อัปโหลด ค่าเริ่มต้น `./uploads` อยู่นอก `public` |
| `BASE_PATH` | path ที่ deploy ค่าเริ่มต้น `/jicc-meeting` (กำหนดตอน build) |
| `DB_CONNECTION_LIMIT` | จำนวน connection สูงสุดของแอป ค่าเริ่มต้น 5 เพราะเซิร์ฟเวอร์ฐานข้อมูลใช้ร่วมกับหลายระบบ |

## ผู้ใช้และสิทธิ์
| บทบาท | ได้มาอย่างไร | ทำอะไรได้ |
|---|---|---|
| ผู้เยี่ยมชม | ไม่ต้องล็อกอิน | ค้นหา ดู Dashboard และดูรายละเอียดได้ ยกเว้นข้อมูลผู้ประสานงาน |
| สมาชิก (`member`) | สมัครเองที่ `/register` | ส่งข้อมูลการประชุมหรือหน่วยงาน ข้อมูลที่ส่งจะอยู่ในสถานะ **รอตรวจ** แก้ไขได้เฉพาะข้อมูลของตนเอง |
| เจ้าหน้าที่ (`editor`) | admin กำหนดให้ | อนุมัติหรือปฏิเสธข้อมูล เพิ่มและแก้ไขข้อมูล (บันทึกแล้วเผยแพร่ทันที) ดูข้อมูลผู้ประสานงาน และส่งออก Excel |
| ผู้ดูแลระบบ (`admin`) | `db:seed` หรือ admin คนอื่นกำหนดให้ | ทำได้ทุกอย่างของ editor และจัดการตัวเลือก คำตอบ "อื่น ๆ" ผู้ใช้ ลบหรือกู้คืนข้อมูล และดูประวัติการแก้ไข |

## โครงสร้าง
```
prisma/            schema.prisma · master-data.ts (ตัวเลือกตั้งต้น) · seed.ts · import-xlsx.ts
src/app/           หน้าเว็บ (/, /search, /meetings, /network, /dashboard, /submit/*, /me, /admin/*)
src/app/actions/   Server Actions: auth, records (บันทึกฟอร์ม), admin
src/app/api/       ไฟล์แนบ (/api/files/[id]) · ส่งออก Excel (/api/export/*)
src/lib/           auth, filters (ตรรกะค้นหาข้อ 9), dashboard, storage, i18n
src/components/    UI, ฟอร์ม, กราฟ, แผนที่
```

## หมายเหตุ
- ไฟล์ xlsx, `uploads/` และ `.env` มีข้อมูลส่วนบุคคลจึงอยู่ใน `.gitignore` ห้ามนำขึ้น repository
- ไฟล์ Excel ที่ส่งออกใช้ชื่อคอลัมน์และรูปแบบ `English (ไทย)` เหมือนไฟล์ต้นฉบับ จึงนำกลับเข้า `db:import` ได้
- แอปทำงานใต้ path `/jicc-meeting` (`basePath` ใน `next.config.ts`) ถ้าต้องการเปลี่ยน ให้กำหนด env `BASE_PATH` ตอน build เช่น `BASE_PATH=/other npm run build` หรือ `BASE_PATH= ` เพื่อรันที่ root
  - ถ้าเขียน URL ภายในเองโดยไม่ผ่าน `next/link`, `redirect()` หรือ `router` (เช่น `<a>` ดาวน์โหลดไฟล์ หรือ `<Image src>`) ต้องครอบด้วย `withBase()` จาก `src/lib/base-path.ts`
  - reverse proxy ต้องส่งต่อ `/jicc-meeting/*` มาที่แอปโดยไม่ตัด prefix ออก
