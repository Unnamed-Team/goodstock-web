import type { ReactElement, ReactNode } from "react";
import { StorefrontSession } from "../../components/navigation/storefront_session";

type TiendaLayoutProps = {
  children: ReactNode;
};

export default function TiendaLayout({
  children,
}: TiendaLayoutProps): ReactElement {
  return <StorefrontSession>{children}</StorefrontSession>;
}
