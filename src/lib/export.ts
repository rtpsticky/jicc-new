import "server-only";
import ExcelJS from "exceljs";

/** ป้ายตัวเลือกแบบเดียวกับ Google Forms: "English (ไทย)" — นำกลับเข้าสคริปต์นำเข้าได้ */
export const label = (o: { nameEn: string; nameTh: string | null } | null | undefined) => (o ? (o.nameTh ? `${o.nameEn} (${o.nameTh})` : o.nameEn) : "");
export const joinLabels = (items: { nameEn: string; nameTh: string | null }[], other?: string | null) =>
  [...items.map(label), ...(other ? [other] : [])].join(", ");

/** Google Forms ใช้เวลาท้องถิ่น — แปลง timestamptz เป็นเวลาไทยแบบไม่มีโซน */
export const bangkok = (d: Date | null | undefined) => (d ? new Date(d.getTime() + 7 * 3600 * 1000) : null);

export async function workbookResponse(sheetName: string, headers: string[], rows: unknown[][], filename: string) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "JICC Border Health";
  const ws = wb.addWorksheet(sheetName, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.addRow(headers);
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F7890" } };
  ws.getRow(1).alignment = { vertical: "middle", wrapText: true };
  ws.getRow(1).height = 36;
  for (const r of rows) ws.addRow(r);
  ws.columns.forEach((c) => (c.width = 28));
  const buf = await wb.xlsx.writeBuffer();
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
