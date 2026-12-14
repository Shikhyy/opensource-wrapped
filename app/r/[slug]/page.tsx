import Link from "next/link";
import { notFound } from "next/navigation";
import PassportExperience from "@/components/passport/PassportExperience";
import { readReport } from "@/lib/database";
import { normalizeReportSnapshot, type YearbookReportSnapshot } from "@/lib/reportTypes";

export const dynamic = "force-dynamic";

export default async function PublicReport({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!/^[A-Za-z0-9_-]{16}$/.test(slug)) notFound();

  let raw: Partial<YearbookReportSnapshot> | null;
  try {
    raw = (await readReport(slug)) as Partial<YearbookReportSnapshot> | null;
  } catch {
    return (
      <main className="public-report-error">
        <p className="cover-kicker">OPENSOURCE WRAPPED</p>
        <h1>The archive is resting.</h1>
        <p>Saved reports are temporarily unavailable. Please try again shortly.</p>
        <Link href="/" className="open-passport-btn">
          Return to desk
        </Link>
      </main>
    );
  }

  if (!raw) notFound();

  const snapshot = normalizeReportSnapshot({ ...raw, slug });
  return <PassportExperience initialReport={snapshot} isPublicReport />;
}
