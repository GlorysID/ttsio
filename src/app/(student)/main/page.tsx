import { redirect } from "next/navigation";

/**
 * `/main` has no index page of its own — only `/main/[moduleId]` exists.
 * The nav no longer links here (Modul points to `/peta-level`); this redirect
 * keeps old `/main` links working by sending them to the module picker.
 */
export default function MainIndexPage() {
  redirect("/peta-level");
}
