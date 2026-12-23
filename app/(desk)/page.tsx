import { TodayDesk } from "@/components/TodayDesk";
import { t } from "@/lib/i18n";
import { readLang } from "@/lib/lang";

export async function generateMetadata() {
  return { title: t(await readLang()).today };
}

export default function HomePage() {
  return <TodayDesk />;
}
