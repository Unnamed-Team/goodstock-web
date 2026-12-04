import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import type { ReactElement, ReactNode } from "react";
import { resolvePublicOrigin } from "../lib/server_api";
import { DEFAULT_SEO_ROUTE } from "../seo_routes";
import "../styles/app.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display-loaded",
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans-loaded",
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono-loaded",
  display: "swap",
});

const publicOrigin = resolvePublicOrigin();

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: DEFAULT_SEO_ROUTE.themeColor,
  colorScheme: "light dark",
};

export const metadata: Metadata = {
  metadataBase: new URL(publicOrigin),
  title: DEFAULT_SEO_ROUTE.title,
  description: DEFAULT_SEO_ROUTE.description,
  applicationName: "GoodStock",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    siteName: "GoodStock",
    locale: "es_CL",
    title: DEFAULT_SEO_ROUTE.title,
    description: DEFAULT_SEO_ROUTE.description,
    url: `${publicOrigin}/`,
    images: [
      {
        url: DEFAULT_SEO_ROUTE.imagePath,
        width: 1200,
        height: 630,
        alt: DEFAULT_SEO_ROUTE.title,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_SEO_ROUTE.title,
    description: DEFAULT_SEO_ROUTE.description,
    images: [DEFAULT_SEO_ROUTE.imagePath],
  },
  robots: {
    index: true,
    follow: true,
  },
};

type RootLayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps): ReactElement {
  return (
    <html
      lang="es-CL"
      className={`${spaceGrotesk.variable} ${ibmPlexSans.variable} ${jetBrainsMono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
