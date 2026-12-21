import Link from "next/link";
import { SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="container-page grid min-h-[55vh] place-items-center py-16 text-center">
      <div>
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-brand-50 text-brand-500"><SearchX className="h-8 w-8" /></div>
        <h1 className="mt-5 text-2xl font-semibold text-slate-900">ไม่พบหน้าที่ต้องการ</h1>
        <p className="mt-1 text-slate-500">Page not found — ข้อมูลอาจถูกลบหรือยังไม่เผยแพร่</p>
        <Link href="/" className="btn btn-primary mt-6">กลับหน้าแรก</Link>
      </div>
    </div>
  );
}
