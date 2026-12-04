"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { APP_ROUTES } from "../../routes_config";

export function RedirectToPanel(): null {
  const router = useRouter();

  useEffect(() => {
    router.replace(APP_ROUTES.reposiciones);
  }, [router]);

  return null;
}
