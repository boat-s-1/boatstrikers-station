import LiveFontRoot from "../../live/LiveFontRoot";
import LiveAdminClient from "./LiveAdminClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "BS LIVE 管理",
  robots: { index: false, follow: false, noarchive: true },
};

export default function AdminLivePage() {
  return <LiveFontRoot><LiveAdminClient /></LiveFontRoot>;
}
