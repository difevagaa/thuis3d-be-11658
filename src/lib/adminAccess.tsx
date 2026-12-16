import { createContext, useContext } from "react";

export interface AdminAccess { full: boolean; pages: string[] }
export const AdminAccessContext = createContext<AdminAccess>({ full: false, pages: [] });
export const useAdminAccess = () => useContext(AdminAccessContext);

export const canAccessAdminPath = (access: AdminAccess, path: string) => {
  if (access.full) return true;
  const clean = path.replace(/\/+$/, "") || "/";
  if (clean === "/admin" || clean === "/admin/dashboard") {
    return access.pages.some((p) => p === "/admin" || p === "/admin/dashboard");
  }
  return access.pages.some((p) => p !== "/admin" && (clean === p || clean.startsWith(p + "/")));
};

