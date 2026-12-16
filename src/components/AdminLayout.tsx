import { ReactNode, useEffect, useState, useCallback, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { AdminSidebar } from "./AdminSidebar";
import { AdminAccessContext, canAccessAdminPath, type AdminAccess } from "@/lib/adminAccess";
import AdminNotificationBell from "./AdminNotificationBell";
import { toast } from "sonner";
import { logger } from "@/lib/logger";
import { Button } from "@/components/ui/button";
import { 
  Tooltip, 
  TooltipContent, 
  TooltipProvider, 
  TooltipTrigger 
} from "@/components/ui/tooltip";
import { 
  Home, 
  RefreshCw, 
  RotateCcw, 
  Maximize, 
  Minimize,
  Shield
} from "lucide-react";
interface AdminLayoutProps {
  children: ReactNode;
}

// Inner component that has access to useSidebar
function AdminLayoutContent({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { setOpen, open } = useSidebar();
  const autoHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mouseLeaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);


  // Toggle fullscreen mode
  const toggleFullscreen = useCallback(() => {
    // Check for browser support
    if (!document.documentElement.requestFullscreen) {
      toast.error("Tu navegador no soporta pantalla completa");
      return;
    }
    
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsFullscreen(true);
        toast.success("Pantalla completa activada");
      }).catch((err) => {
        logger.error("Error entering fullscreen:", { error: err });
        toast.error("No se pudo activar pantalla completa");
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
        toast.success("Pantalla completa desactivada");
      }).catch((err) => {
        logger.error("Error exiting fullscreen:", { error: err });
      });
    }
  }, []);

  // Refresh the page
  const handleRefreshPage = useCallback(() => {
    window.location.reload();
  }, []);

  // Refresh data (re-run queries, trigger a global refresh event)
  const handleRefreshData = useCallback(() => {
    setIsRefreshing(true);
    // Dispatch a custom event that components can listen to for refreshing their data
    window.dispatchEvent(new CustomEvent("admin-refresh-data"));
    toast.success("Actualizando datos...");
    // Reset the refreshing state after a short delay
    setTimeout(() => setIsRefreshing(false), 1000);
  }, []);

  // Listen for fullscreen change events
  useEffect(() => {
    // Check for browser support before adding listener
    if (typeof document.fullscreenElement === "undefined") {
      return;
    }
    
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);
  
  return (
    <div className="min-h-screen flex flex-col w-full bg-background">
      {/* Header - Fixed at top with glassmorphism */}
      <header className="h-14 md:h-16 flex items-center bg-background/80 backdrop-blur-xl border-b border-border/30 sticky top-0 z-50 shrink-0 shadow-sm">
        <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-4 md:px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3 md:gap-4 min-w-0 flex-1 overflow-hidden">
            <SidebarTrigger className="flex-shrink-0 h-8 w-8" />
            <div className="flex items-center gap-2 md:gap-3 min-w-0 overflow-hidden flex-1">
              <div className="w-7 h-7 md:w-8 md:h-8 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center flex-shrink-0">
                <Shield className="h-3.5 w-3.5 md:h-4 md:w-4 text-primary-foreground" />
              </div>
              <h1 className="text-sm md:text-base lg:text-lg font-bold text-foreground truncate overflow-hidden">
                <span className="hidden sm:inline">Panel de Administración</span>
                <span className="inline sm:hidden">Admin</span>
              </h1>
            </div>
          </div>
          <TooltipProvider delayDuration={300}>
            <div className="flex items-center gap-0.5 sm:gap-1 md:gap-2 flex-shrink-0">
              {/* Home - Go to homepage */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => navigate("/")}
                    className="h-8 w-8 md:h-9 md:w-9 hover:bg-muted"
                  >
                    <Home className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">Inicio</p>
                </TooltipContent>
              </Tooltip>

              {/* Refresh Page */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={handleRefreshPage}
                    className="h-8 w-8 md:h-9 md:w-9 hover:bg-muted"
                  >
                    <RotateCcw className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">Recargar</p>
                </TooltipContent>
              </Tooltip>

              {/* Refresh Data - Hidden on small mobile */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={handleRefreshData}
                    className="h-8 w-8 md:h-9 md:w-9 hover:bg-muted hidden sm:flex"
                    disabled={isRefreshing}
                  >
                    <RefreshCw className={`h-4 w-4 md:h-5 md:w-5 text-muted-foreground ${isRefreshing ? "animate-spin" : ""}`} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">Actualizar datos</p>
                </TooltipContent>
              </Tooltip>

              {/* Toggle Fullscreen - Hidden on mobile */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={toggleFullscreen}
                    className="h-8 w-8 md:h-9 md:w-9 hover:bg-muted hidden lg:flex"
                  >
                    {isFullscreen ? (
                      <Minimize className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground" />
                    ) : (
                      <Maximize className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">{isFullscreen ? "Salir" : "Pantalla completa"}</p>
                </TooltipContent>
              </Tooltip>

              {/* Notification Bell */}
              <AdminNotificationBell />
            </div>
          </TooltipProvider>
        </div>
      </header>
      
      {/* Main area with sidebar */}
      <div className="flex flex-1 w-full overflow-hidden">
        <AdminSidebar />
        <main className="flex-1 bg-muted/30 overflow-auto pb-16 sm:pb-20 md:pb-6">
          {/* Centered content container for admin */}
          <div className="w-full max-w-[1400px] mx-auto p-4 sm:p-5 md:p-6 lg:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Control de acceso al panel
//  · admin / superadmin → acceso total
//  · roles personalizados → solo las páginas /admin/... marcadas en "Roles y permisos"
//  · el rol "client" (todos los clientes) NO da acceso al panel
// Se guarda en memoria 2 minutos para no consultar la base de datos en cada página.
// ---------------------------------------------------------------------------
let accessCache: { userId: string; at: number; access: AdminAccess | null } | null = null;
supabase.auth.onAuthStateChange(() => { accessCache = null; });

async function loadAdminAccess(userId: string): Promise<AdminAccess | null> {
  if (accessCache && accessCache.userId === userId && Date.now() - accessCache.at < 120_000) return accessCache.access;
  const { data: rolesData, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  if (error) throw error;
  const roles = (rolesData || []).map((r) => String(r.role || "").trim().toLowerCase()).filter(Boolean);
  let access: AdminAccess | null = null;
  if (roles.includes("admin") || roles.includes("superadmin")) {
    access = { full: true, pages: [] };
  } else {
    const custom = roles.filter((r) => r !== "client");
    if (custom.length) {
      const { data } = await supabase.from("custom_roles").select("allowed_pages").in("name", custom);
      const pages = Array.from(new Set((data || []).flatMap((r) => (r.allowed_pages as string[] | null) || [])))
        .filter((p) => p.startsWith("/admin"));
      if (pages.length) access = { full: false, pages };
    }
  }
  accessCache = { userId, at: Date.now(), access };
  return access;
}

export const AdminLayout = ({ children }: AdminLayoutProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [access, setAccess] = useState<AdminAccess | null>(
    accessCache && Date.now() - accessCache.at < 120_000 ? accessCache.access : null
  );
  const [checking, setChecking] = useState(!access);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) {
          toast.error("Debes iniciar sesión");
          navigate("/auth", { replace: true });
          return;
        }
        const a = await loadAdminAccess(session.user.id);
        if (cancelled) return;
        if (!a) {
          toast.error("No tienes permisos de administrador");
          navigate("/", { replace: true });
          return;
        }
        setAccess(a);
      } catch (error: unknown) {
        logger.error("Error checking admin access:", { error });
        if (!cancelled) {
          toast.error("No se pudieron comprobar los permisos. Revisa tu conexión y recarga.");
        }
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();
    return () => { cancelled = true; };
  }, [navigate]);

  // Página no permitida para este rol → a la primera página permitida
  const allowed = access ? canAccessAdminPath(access, location.pathname) : false;
  useEffect(() => {
    if (access && !allowed) {
      toast.error("Tu rol no tiene acceso a esta sección");
      navigate(access.pages[0] || "/", { replace: true });
    }
  }, [access, allowed, navigate]);

  if (checking && !access) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" aria-label="Verificando permisos" />
      </div>
    );
  }

  if (!access || !allowed) return null;

  return (
    <AdminAccessContext.Provider value={access}>
      <SidebarProvider>
        <AdminLayoutContent>{children}</AdminLayoutContent>
      </SidebarProvider>
    </AdminAccessContext.Provider>
  );
};
