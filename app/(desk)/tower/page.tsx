import { TowerDesk } from "@/components/TowerDesk";
import { t } from "@/lib/i18n";
import { readLang } from "@/lib/lang";

export async function generateMetadata() {
  return { title: t(await readLang()).tower };
}

export default function TowerPage() {
  return <TowerDesk />;
}
