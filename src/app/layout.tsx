import type { Metadata } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";

const titulo = Cormorant_Garamond({
  variable: "--fonte-titulo",
  subsets: ["latin"],
  weight: ["500", "600"],
  display: "swap",
});

const texto = Jost({
  variable: "--fonte-texto",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Lumeliz Semijoias",
  description: "Semijoias Lumeliz.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${texto.variable}`}>
      <body>{children}</body>
    </html>
  );
}
