import type { Metadata, Viewport } from "next";
import { Archivo, Atkinson_Hyperlegible_Next } from "next/font/google";
import { Suspense, type ReactElement, type ReactNode } from "react";
import { PanelTour } from "../components/ops_dashboard/panel_tour";
import { resolvePublicOrigin } from "../lib/server_api";
import { DEFAULT_SEO_ROUTE } from "../seo_routes";
import "../styles/app.css";

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-display-loaded",
  display: "swap",
});

const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  variable: "--font-sans-loaded",
  adjustFontFallback: false,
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
      className={`${archivo.variable} ${atkinson.variable}`}
    >
      <body>{children}<Suspense fallback={null}><PanelTour /></Suspense></body>
    </html>
  );
}
