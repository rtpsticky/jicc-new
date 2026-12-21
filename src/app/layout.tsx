import type { Metadata } from "next";
import { Kanit } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getLang } from "@/lib/i18n";

const kanit = Kanit({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-kanit",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "JICC Border Health — ฐานข้อมูลความร่วมมือสาธารณสุขชายแดน",
    template: "%s · JICC Border Health",
  },
  description:
    "ฐานข้อมูลการประชุมและเครือข่ายหน่วยงานด้านสาธารณสุขชายแดนไทย–เมียนมา — ศูนย์เรียนรู้ทางการแพทย์และสาธารณสุขชายแดน และพื้นที่เฉพาะ",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const lang = await getLang();
  return (
    <html lang={lang} className={kanit.variable}>
      <body className="flex min-h-screen flex-col font-sans">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
