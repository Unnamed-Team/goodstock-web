import type { ReactElement, ReactNode } from "react";
import { PanelLayout } from "../../components/layout/panel_layout";

type PanelAppLayoutProps = {
  children: ReactNode;
};

export default function PanelAppLayout({
  children,
}: PanelAppLayoutProps): ReactElement {
  return <PanelLayout>{children}</PanelLayout>;
}
