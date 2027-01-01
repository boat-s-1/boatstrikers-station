import LiveFontRoot from "./LiveFontRoot";
import LiveRoom from "./LiveRoom";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: "BS LIVE",
  description: "一果・キイナ・初音のリアルタイム配信とコメントを楽しめます。",
  alternates: { canonical: "/live" },
};

export default function LivePage() {
  return <LiveFontRoot><LiveRoom /></LiveFontRoot>;
}
