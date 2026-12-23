import { ConnectDesk } from "@/components/ConnectDesk";
import { t } from "@/lib/i18n";
import { readLang } from "@/lib/lang";

export async function generateMetadata() {
  return { title: t(await readLang()).api };
}

export default function ConnectPage() {
  return <ConnectDesk />;
}
