import { Bricolage_Grotesque } from "next/font/google";
import type { ReactElement, ReactNode } from "react";
import { StorefrontSession } from "../../components/navigation/storefront_session";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-cuadra-loaded",
  display: "swap",
});

type TiendaLayoutProps = {
  children: ReactNode;
};

export default function TiendaLayout({
  children,
}: TiendaLayoutProps): ReactElement {
  return (
    <StorefrontSession>
      <div className={`cuadra ${bricolage.variable}`}>{children}</div>
    </StorefrontSession>
  );
}
