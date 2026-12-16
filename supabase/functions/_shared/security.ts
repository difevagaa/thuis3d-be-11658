// Utilidades de seguridad compartidas por las Edge Functions
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.1";

export interface Caller {
  isService: boolean;
  isAdmin: boolean;
  userId: string | null;
  email: string | null;
}

/** Identifica quién llama: service role (triggers/otras funciones), admin o usuario. */
export async function getCaller(req: Request): Promise<Caller | null> {
  const authHeader = req.headers.get("Authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (!token) return null;

  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (serviceKey && token === serviceKey) {
    return { isService: true, isAdmin: true, userId: null, email: null };
  }

  const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", serviceKey);
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return null;

  const { data: roles } = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", data.user.id)
    .in("role", ["admin", "superadmin"]);

  return {
    isService: false,
    isAdmin: !!roles && roles.length > 0,
    userId: data.user.id,
    email: data.user.email ?? null,
  };
}

export function unauthorized(corsHeaders: Record<string, string>): Response {
  return new Response(JSON.stringify({ success: false, error: "Unauthorized" }), {
    status: 401,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
