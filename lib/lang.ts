import { cookies } from "next/headers";
import { isLang, type Lang } from "./i18n";

export async function readLang(): Promise<Lang> {
  const value = (await cookies()).get("lang")?.value;
  return isLang(value) ? value : "en";
}
