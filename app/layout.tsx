import type { Metadata, Viewport } from "next";
import { Archivo, Climate_Crisis, Graduate } from "next/font/google";
import LoginRacket from "@/components/LoginRacket";
import PageLoader from "@/components/PageLoader";
import Reveal from "@/components/Reveal";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { DESCRIPTION, SITE_NAME, SITE_URL, TAGLINE } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"] });
// Huruf judul club: paling mirip tulisan NOBE di logo.
const climate = Climate_Crisis({
  variable: "--font-climate",
  weight: "400",
  subsets: ["latin"],
});
const graduate = Graduate({
  variable: "--font-graduate",
  weight: "400",
  subsets: ["latin"],
});

const TITLE = `${SITE_NAME} — ${TAGLINE}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: `%s — ${SITE_NAME}` },
  description: DESCRIPTION,
  manifest: "/site.webmanifest",
  appleWebApp: { capable: true, title: "NOBE", statusBarStyle: "default" },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export const viewport: Viewport = { themeColor: "#109b58" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // Variabel font harus di <html>: @theme Tailwind baca var(--font-*) di :root.
    <html lang="id" className={`${archivo.variable} ${climate.variable} ${graduate.variable}`}>
      <body className="antialiased">
        <a
          href="#main"
          className="fixed left-4 top-4 z-[100] -translate-y-24 bg-ink px-4 py-2 text-xs font-bold uppercase tracking-widest text-paper transition-transform focus:translate-y-0"
        >
          Langsung ke konten
        </a>
        <Nav />
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <Footer />
        <LoginRacket />
        <PageLoader />
        <Reveal />
      </body>
    </html>
  );
}
