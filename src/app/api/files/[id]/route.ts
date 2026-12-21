import { prisma } from "@/lib/prisma";
import { getUser, isStaff } from "@/lib/auth";
import { readUpload } from "@/lib/storage";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = parseInt((await params).id, 10);
  if (!Number.isFinite(id)) return new Response("Not found", { status: 404 });
  const a = await prisma.attachment.findUnique({ where: { id }, include: { meeting: { select: { status: true, deletedAt: true, createdById: true } } } });
  if (!a) return new Response("Not found", { status: 404 });
  if (!a.storageKey) return Response.redirect(a.url ?? "/", 302);

  const visible = a.meeting.status === "approved" && !a.meeting.deletedAt;
  if (!visible) {
    const u = await getUser();
    if (!isStaff(u) && u?.id !== a.meeting.createdById) return new Response("Not found", { status: 404 });
  }
  try {
    const buf = await readUpload(a.storageKey);
    const inline = a.kind === "image" || a.mimeType === "application/pdf";
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": a.mimeType ?? "application/octet-stream",
        "Content-Length": String(buf.length),
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(a.originalName ?? "file")}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": visible ? "public, max-age=86400" : "private, no-store",
      },
    });
  } catch {
    return new Response("File missing", { status: 404 });
  }
}
