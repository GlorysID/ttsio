import type { DefaultSession } from "next-auth";
import type { Role } from "@/lib/roles";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
      avatarColor?: string | null;
      gradeLevel?: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    role?: Role;
    avatarColor?: string | null;
    gradeLevel?: string | null;
  }
}

// Auth.js v5 reads JWT types from `@auth/core/jwt`; augment it there as well as
// the `next-auth/jwt` re-export so the `jwt` callback token is strongly typed.
declare module "@auth/core/jwt" {
  interface JWT {
    id?: string;
    role?: Role;
    avatarColor?: string | null;
    gradeLevel?: string | null;
    /** ms epoch of the last DB re-validation of this token. */
    checkedAt?: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: Role;
    avatarColor?: string | null;
    gradeLevel?: string | null;
    checkedAt?: number;
  }
}