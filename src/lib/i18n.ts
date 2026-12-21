import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { dicts } from "./dict";
import type { Lang } from "./utils";

export const getLang = cache(async (): Promise<Lang> => {
  const v = (await cookies()).get("lang")?.value;
  return v === "en" ? "en" : "th";
});

export async function getT() {
  const lang = await getLang();
  return { lang, t: dicts[lang] };
}
