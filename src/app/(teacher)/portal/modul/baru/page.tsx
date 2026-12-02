import { requireRole } from "@/lib/auth-guards";
import { CreateModuleForm } from "@/components/teacher/CreateModuleForm";

export default async function BuatModulPage() {
  await requireRole("TEACHER", "ADMIN");
  return <CreateModuleForm />;
}
