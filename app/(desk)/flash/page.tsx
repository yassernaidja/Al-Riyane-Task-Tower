import { FlashDesk } from "@/components/FlashDesk";
import { t } from "@/lib/i18n";
import { readLang } from "@/lib/lang";

export async function generateMetadata() {
  return { title: t(await readLang()).flash };
}

export default function FlashPage() {
  return <FlashDesk />;
}
