import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth-guards";
import { isStaff } from "@/lib/roles";

export default async function StudentLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await requireUser();
  // Staff have no student view: send them to their portal.
  if (isStaff(session.user.role)) redirect("/portal");
  return children;
}
