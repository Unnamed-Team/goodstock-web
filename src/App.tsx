import { createHead, UnheadProvider } from "@unhead/react/client";
import type { ReactElement } from "react";
import { RouterProvider } from "react-router";
import { appRouter } from "./routes";

const head = createHead();

export function App(): ReactElement {
  return (
    <UnheadProvider value={head}>
      <RouterProvider router={appRouter} />
    </UnheadProvider>
  );
}
