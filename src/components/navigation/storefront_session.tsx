"use client";

import type { ReactNode } from "react";
import { useOperationsSession } from "../../hooks/use_operations_session";

type StorefrontSessionProps = {
  children: ReactNode;
};

export function StorefrontSession({
  children,
}: StorefrontSessionProps): ReactNode {
  useOperationsSession();
  return children;
}
