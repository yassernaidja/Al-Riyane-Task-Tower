import { LightsDesk } from "@/components/LightsDesk";
import { t } from "@/lib/i18n";
import { readLang } from "@/lib/lang";

export async function generateMetadata() {
  return { title: t(await readLang()).lights };
}

export default function LightsPage() {
  return <LightsDesk />;
}
