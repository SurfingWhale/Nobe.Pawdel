import type { Metadata } from "next";
import AdminApp from "./AdminApp";

export const metadata: Metadata = {
  title: "Admin",
  // Punya manifest & ikon sendiri, jadi bisa dipasang sebagai aplikasi terpisah.
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "NOBE Admin", statusBarStyle: "default" },
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminApp />;
}
