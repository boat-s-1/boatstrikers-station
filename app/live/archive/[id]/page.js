import LiveRoom from "../../LiveRoom";

export const metadata = {
  title: "BS LIVE アーカイブ",
  robots: { index: false, follow: true },
};

export default async function LiveArchiveDetailPage({ params }) {
  const { id } = await params;
  return <LiveRoom archiveId={id} readOnly />;
}
