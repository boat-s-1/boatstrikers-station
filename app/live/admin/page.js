import AdminClient from "./AdminClient";

export const metadata = {
  title: "BS LIVE 管理",
  robots: { index: false, follow: false, noarchive: true },
};

export default function LiveAdminPage() {
  return <AdminClient />;
}
