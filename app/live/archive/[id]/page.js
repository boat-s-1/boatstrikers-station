import LiveFontRoot from "../../LiveFontRoot";
import LiveRoom from "../../LiveRoom";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: "BS LIVE アーカイブ",
  robots: { index: false, follow: true },
};

export default async function LiveArchiveDetailPage({ params }) {
  const { id } = await params;
  return <LiveFontRoot><LiveRoom archiveId={id} readOnly /></LiveFontRoot>;
}
