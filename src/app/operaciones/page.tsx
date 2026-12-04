import { redirect } from "next/navigation";
import { APP_ROUTES } from "../../routes_config";

export default function OperacionesLegacyPage(): never {
  redirect(APP_ROUTES.reposiciones);
}
