import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Box, Layers, Droplets, Rocket, Cog, Wrench, Sparkles, Building2, PenTool, Boxes,
  Gauge, Ruler, Palette, MapPin, Lightbulb, Gift, Shield, Truck, type LucideIcon,
} from "lucide-react";

// Solo los iconos que usa el sitio (importar todo lucide engordaría la web ~700 kB)
const ICONS: Record<string, LucideIcon> = {
  Box, Layers, Droplets, Rocket, Cog, Wrench, Sparkles, Building2, PenTool, Boxes,
  Gauge, Ruler, Palette, MapPin, Lightbulb, Gift, Shield, Truck,
};
import { withBase } from "@/lib/basePath";
import { cn } from "@/lib/utils";

/** Icono lucide por nombre (con respaldo) */
export function Icon({ name, className }: { name: string; className?: string }) {
  const C = ICONS[name] || Box;
  return <C className={className} aria-hidden="true" />;
}

/** Aparición suave al entrar en pantalla (respeta "reducir movimiento") */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { rootMargin: "0px 0px -10% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={cn("transition-all duration-700 ease-out", shown ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6", className)}
      style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

/**
 * Imagen del sitio (public/images/site). Si el archivo aún no existe muestra un
 * fondo degradado elegante con icono, nunca una imagen rota.
 */
export function SiteImage({ name, alt, className, icon = "Box", label, priority }: {
  name?: string; alt: string; className?: string; icon?: string; label?: string; priority?: boolean;
}) {
  const [failed, setFailed] = useState(!name);
  return (
    <div className={cn("relative overflow-hidden bg-gradient-to-br from-slate-100 via-white to-sky-50", className)}>
      {!failed && name && (
        <img src={withBase(`/images/site/${name}`)} alt={alt} loading={priority ? "eager" : "lazy"} decoding="async"
          {...({ fetchpriority: priority ? "high" : "auto" } as Record<string, string>)}
          onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover" />
      )}
      {failed && (
        <div className="absolute inset-0 flex items-center justify-center" aria-label={alt} role="img">
          <div className="absolute inset-0 opacity-[0.35] [background-image:repeating-linear-gradient(0deg,transparent_0,transparent_7px,rgb(148_163_184/.25)_7px,rgb(148_163_184/.25)_8px)]" />
          <Icon name={icon} className="relative h-14 w-14 text-slate-400" />
        </div>
      )}
      {label && !failed && (
        <span className="absolute bottom-2 right-2 rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur">{label}</span>
      )}
    </div>
  );
}

export function Section({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return <section id={id} className={cn("px-5 py-20 sm:px-8 md:py-28", className)}><div className="mx-auto max-w-6xl">{children}</div></section>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-primary">{children}</p>;
}

export function Headline({ children, className }: { children: ReactNode; className?: string }) {
  return <h2 className={cn("text-balance text-4xl font-bold tracking-tight text-foreground md:text-5xl", className)}>{children}</h2>;
}
