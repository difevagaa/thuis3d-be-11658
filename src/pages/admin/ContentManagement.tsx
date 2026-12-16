import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Home, Link2, Settings2, LayoutTemplate, ExternalLink, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import FooterLinks from "./content/FooterLinks";

type HomeLayout = "design" | "builder";

/**
 * Contenido del sitio.
 * - Portada: elegir entre el diseño Thuis3D (textos en src/content/siteContent.ts, datos de
 *   empresa desde el Personalizador) o una portada hecha con el Constructor de páginas.
 * - Pie de página: enlaces del footer.
 * (Las antiguas pestañas de banners/tarjetas/características se eliminaron: la web no las mostraba.)
 */
export default function ContentManagement() {
  const [layout, setLayout] = useState<HomeLayout>("design");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.from("site_settings").select("setting_value").eq("setting_key", "home_layout").maybeSingle()
      .then(({ data }) => { if (data?.setting_value === "builder") setLayout("builder"); setLoading(false); });
  }, []);

  const save = async (value: HomeLayout) => {
    setSaving(true);
    const { error } = await supabase.from("site_settings").upsert(
      { setting_key: "home_layout", setting_value: value, setting_group: "content", updated_at: new Date().toISOString() },
      { onConflict: "setting_key" }
    );
    setSaving(false);
    if (error) return toast.error("No se pudo guardar: " + error.message);
    setLayout(value);
    toast.success(value === "design" ? "Portada: diseño Thuis3D" : "Portada: Constructor de páginas");
  };

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center gap-2">
        <Settings2 className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Contenido del sitio</h1>
          <p className="text-muted-foreground">Portada y pie de página</p>
        </div>
      </div>

      <Tabs defaultValue="home">
        <TabsList>
          <TabsTrigger value="home" className="gap-2"><Home className="h-4 w-4" />Portada</TabsTrigger>
          <TabsTrigger value="footer" className="gap-2"><Link2 className="h-4 w-4" />Pie de página</TabsTrigger>
        </TabsList>

        <TabsContent value="home" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>¿Qué portada se muestra?</CardTitle>
              <CardDescription>El cambio se aplica al instante en la web.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : (
                <RadioGroup value={layout} onValueChange={(v) => save(v as HomeLayout)} disabled={saving} className="space-y-3">
                  <Label htmlFor="l-design" className="flex cursor-pointer gap-3 rounded-xl border p-4 has-[:checked]:border-primary">
                    <RadioGroupItem id="l-design" value="design" className="mt-1" />
                    <div>
                      <p className="font-semibold">Diseño Thuis3D (recomendado)</p>
                      <p className="text-sm text-muted-foreground">
                        Portada estilo Apple con servicios, litofanías, materiales y preguntas frecuentes. Muestra los
                        productos marcados como <b>Destacado</b> y los datos de empresa del <b>Personalizador</b>.
                      </p>
                    </div>
                  </Label>
                  <Label htmlFor="l-builder" className="flex cursor-pointer gap-3 rounded-xl border p-4 has-[:checked]:border-primary">
                    <RadioGroupItem id="l-builder" value="builder" className="mt-1" />
                    <div>
                      <p className="font-semibold">Constructor de páginas</p>
                      <p className="text-sm text-muted-foreground">Portada hecha a mano con las secciones de la página «home» del Constructor.</p>
                    </div>
                  </Label>
                </RadioGroup>
              )}
              <div className="flex flex-wrap gap-2 pt-2">
                <Button asChild variant="outline"><Link to="/admin/page-builder"><LayoutTemplate className="mr-2 h-4 w-4" />Abrir Constructor de páginas</Link></Button>
                <Button asChild variant="outline"><Link to="/admin/personalizador">Datos de empresa y colores</Link></Button>
                <Button asChild variant="ghost"><a href={import.meta.env.BASE_URL} target="_blank" rel="noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Ver la portada</a></Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="footer" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Enlaces del pie de página</CardTitle>
              <CardDescription>Se muestran en todas las páginas (también en móvil).</CardDescription>
            </CardHeader>
            <CardContent><FooterLinks /></CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
