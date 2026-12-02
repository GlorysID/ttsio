import { requireRole } from "@/lib/auth-guards";
import { AdminManageClient } from "@/components/teacher/AdminManageClient";
import { getAdminManageData } from "@/features/admin/queries";

export default async function GuruKelasPage() {
  await requireRole("ADMIN");
  const data = await getAdminManageData();
  return <AdminManageClient {...data} />;
}
