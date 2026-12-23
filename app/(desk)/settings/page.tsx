import { SettingsDesk } from "@/components/SettingsDesk";
import { t } from "@/lib/i18n";
import { readLang } from "@/lib/lang";

export async function generateMetadata() {
  return { title: t(await readLang()).settings };
}

export default function SettingsPage() {
  return <SettingsDesk />;
}
