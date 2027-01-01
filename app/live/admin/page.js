import { redirect } from "next/navigation";

export const metadata = {
  title: "BS LIVE 管理",
  robots: { index: false, follow: false, noarchive: true },
};

export default function LiveAdminRedirectPage() {
  redirect("/admin/live");
}
