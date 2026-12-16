import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Save, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

const FIELDS = [
  { key: "lithophane_base_fee", label: "Tarifa fija por litofanía (€)", def: 6, step: 0.5 },
  { key: "lithophane_minimum_price", label: "Precio mínimo por unidad (€)", def: 15, step: 0.5 },
  { key: "lithophane_profit_multiplier", label: "Multiplicador de beneficio", def: 3, step: 0.1 },
  { key: "lithophane_color_multiplier", label: "Recargo litofanía a color (×)", def: 1.35, step: 0.05 },
] as const;

/** Ajustes de precio del estudio de litofanías (se guardan junto a la calculadora 3D) */
export function LithophanePricingSettings() {
  const [values, setValues] = useState<Record<string, number>>({});
  const [allowDownload, setAllowDownload] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase
      .from("printing_calculator_settings")
      .select("setting_key, setting_value")
      .like("setting_key", "lithophane_%")
      .then(({ data }) => {
        const v: Record<string, number> = {};
        for (const f of FIELDS) {
          const raw = data?.find((r) => r.setting_key === f.key)?.setting_value;
          v[f.key] = raw != null && Number.isFinite(Number(raw)) ? Number(raw) : f.def;
        }
        setValues(v);
        const allow = data?.find((r) => r.setting_key === "lithophane_allow_customer_download")?.setting_value;
        setAllowDownload(allow === true || String(allow) === "true");
      });
  }, []);

  const save = async () => {
    setSaving(true);
    const rows = [
      ...FIELDS.map((f) => ({ setting_key: f.key, setting_value: values[f.key] ?? f.def })),
      { setting_key: "lithophane_allow_customer_download", setting_value: allowDownload },
    ];
    const { error } = await supabase.from("printing_calculator_settings").upsert(rows as never, { onConflict: "setting_key" });
    setSaving(false);
    if (error) toast.error("No se pudieron guardar los ajustes");
    else toast.success("Ajustes de litofanías guardados");
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-lg">
          Precios del estudio de litofanías
          <Button asChild size="sm" variant="outline"><Link to="/litofanias" target="_blank"><ExternalLink className="mr-1 h-4 w-4" />Abrir estudio</Link></Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          El precio usa los costes de filamento PLA, electricidad y desgaste de la calculadora 3D, más estos valores.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FIELDS.map((f) => (
            <div key={f.key} className="space-y-1.5">
              <Label className="text-xs">{f.label}</Label>
              <Input type="number" step={f.step} min={0} value={values[f.key] ?? f.def}
                onChange={(e) => setValues((v) => ({ ...v, [f.key]: Number(e.target.value) }))} />
            </div>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={allowDownload} onCheckedChange={setAllowDownload} />
          Permitir a los clientes descargar el STL (si está apagado, solo los admins pueden descargarlo)
        </label>
        <Button onClick={save} disabled={saving}><Save className="mr-2 h-4 w-4" />Guardar</Button>
      </CardContent>
    </Card>
  );
}
