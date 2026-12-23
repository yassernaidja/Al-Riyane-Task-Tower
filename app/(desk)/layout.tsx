import { DeskNav } from "@/components/DeskNav";
import { readLang } from "@/lib/lang";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  const copy = t(await readLang());
  return (
    <>
      <a className="skip" href="#content">{copy.skip}</a>
      <div className="desk">
        <DeskNav />
        <main id="content" className="desk-main">{children}</main>
      </div>
    </>
  );
}
