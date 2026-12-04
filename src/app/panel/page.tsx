import { redirect } from "next/navigation";
import { APP_ROUTES } from "../../routes_config";

export default function PanelIndexPage(): never {
  redirect(APP_ROUTES.reposiciones);
}
