import { SectionRenderer } from "@/components/page-builder/SectionRenderer";
import { usePageSections } from "@/hooks/usePageSections";

/** Portada construida con el Constructor de páginas (página "home"). */
export default function HomeBuilder() {
  const { sections, loading } = usePageSections("home");
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" />
      </div>
    );
  }
  return (
    <div className="min-h-screen">
      <SectionRenderer sections={sections} />
      {sections.length === 0 && (
        <p className="py-24 text-center text-muted-foreground">
          La portada del constructor está vacía. Añade secciones en Admin → Constructor de páginas → Inicio.
        </p>
      )}
    </div>
  );
}
