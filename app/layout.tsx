import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin"] });
const body = Figtree({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Tiffin Trail", template: "%s | Tiffin Trail" },
  description: "Food delivery across Bengaluru. Every rating comes from a delivered order.",
};
export const viewport: Viewport = { themeColor: "#ffc93c" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <header className="site-header">
          <Link href="/" className="brand">
            <span className="brand-mark" aria-hidden>
              T
            </span>
            Tiffin Trail
          </Link>
          <nav aria-label="Main">
            <Link href="/#how-it-works">How it works</Link>
            <Link href="/#restaurants" className="nav-cta">
              Order now
            </Link>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
