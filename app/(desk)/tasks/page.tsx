import { TasksDesk } from "@/components/TasksDesk";
import { t } from "@/lib/i18n";
import { readLang } from "@/lib/lang";

export async function generateMetadata() {
  return { title: t(await readLang()).task };
}

export default function TasksPage() {
  return <TasksDesk />;
}
