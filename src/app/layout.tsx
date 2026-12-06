import type { Metadata } from "next";
import { Geist, Geist_Mono, Cormorant_Garamond, Poppins, DM_Serif_Display } from "next/font/google";
import "./globals.css";
import LoadingScreen from "@/components/loading-screen/loading-screen";
import PageTransition from "@/components/page-transition/page-transition";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Eskiden globals.css içinde render-engelleyici Google Fonts @import ile yükleniyordu.
// next/font ile kendi sunucumuzdan, ön yüklemeli ve layout-shift'siz servis ediliyor.
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant-nf",
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
  preload: false,
});

const poppins = Poppins({
  variable: "--font-poppins-nf",
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const dmSerif = DM_Serif_Display({
  variable: "--font-display-nf",
  subsets: ["latin", "latin-ext"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Babur Mobilya",
  description: "Evinizi Sanata Dönüştürün",
  icons: {
    icon: [
      { url: "/favicon/favicon.ico", rel: "shortcut icon" },
      { url: "/favicon/favicon-96x96.png", sizes: "96x96", type: "image/png" },
    ],
    apple: { url: "/favicon/apple-touch-icon.png", sizes: "180x180" },
  },
  manifest: "/favicon/site.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="tr"
      className={`${geistSans.variable} ${geistMono.variable} ${cormorant.variable} ${poppins.variable} ${dmSerif.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <LoadingScreen />
        <PageTransition>{children}</PageTransition>

      </body>
    </html>
  );
}
