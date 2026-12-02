import { requireRole } from "@/lib/auth-guards";
import { PortalShell } from "@/components/teacher/PortalShell";

export default async function TeacherPortalLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Only TEACHER and ADMIN accounts may access the portal.
  const session = await requireRole("TEACHER", "ADMIN");
  return (
    <PortalShell
      role={session.user.role === "ADMIN" ? "ADMIN" : "TEACHER"}
      teacherName={session.user.name ?? "Pengguna"}
      teacherRole={
        session.user.role === "ADMIN" ? "Portal Admin" : "Portal Guru"
      }
    >
      {children}
    </PortalShell>
  );
}
