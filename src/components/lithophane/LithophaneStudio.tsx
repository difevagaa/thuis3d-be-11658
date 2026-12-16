import { lazyRetry } from "@/lib/lazyRetry";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from "recharts";
import {
  Upload, Sliders, Shapes, Type, Palette, Eye, Download, ShoppingCart, RotateCw, FlipHorizontal, FlipVertical,
  Lightbulb, LightbulbOff, Box, Loader2, RefreshCcw, Clock, Weight, Zap, Ruler, Layers, Sparkles, Info,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { LithophanyImageUploader } from "@/components/lithophany/LithophanyImageUploader";
import { SHAPES, getShape, maskContains } from "@/lib/lithophane/shapes";
import { DEFAULT_ADJUSTMENTS, DEFAULT_CROP, histogram } from "@/lib/lithophane/image";
import {
  DEFAULT_FRAME, DEFAULT_PRINT, DEFAULT_TEXT, buildLithophaneParts, gridSize, estimate, prepareLithophane, type PreparedLithophane,
} from "@/lib/lithophane/generator";
import { drawLitPreview, loadRgbImage, renderTextMask, downloadBlob, dataUrlToBlob } from "@/lib/lithophane/browser";
import { exportParts } from "@/lib/lithophane/export";
import { DEFAULT_PRICING, priceLithophane, pricingFromSettings } from "@/lib/lithophane/pricing";
import type { ImageAdjustments, LithophaneSettings, MeshPart, RgbImage, ShapeDefinition } from "@/lib/lithophane/types";

const LithophaneViewer3D = lazyRetry(() => import("./LithophaneViewer3D"));

type Step = "image" | "adjust" | "shape" | "text" | "color" | "preview";

const PRESETS: { id: string; es: string; en: string; values: Partial<ImageAdjustments> }[] = [
  { id: "natural", es: "Natural", en: "Natural", values: { contrast: 10, sharpen: 25, autoLevels: true, gamma: 1, equalize: 0, shadows: 0, highlights: 0 } },
  { id: "portrait", es: "Retrato", en: "Portrait", values: { contrast: 5, sharpen: 15, denoise: 30, shadows: 20, autoLevels: true, gamma: 1.1 } },
  { id: "landscape", es: "Paisaje", en: "Landscape", values: { contrast: 25, sharpen: 40, autoLevels: true, equalize: 25 } },
  { id: "dark", es: "Foto oscura", en: "Dark photo", values: { exposure: 0.6, shadows: 45, gamma: 1.3, autoLevels: true } },
  { id: "drawing", es: "Dibujo / logo", en: "Drawing / logo", values: { contrast: 60, sharpen: 10, equalize: 0, autoLevels: true } },
];

const LIGHT_COLORS = [
  { id: "#ffd9a0", es: "Cálida", en: "Warm" },
  { id: "#ffffff", es: "Neutra", en: "Neutral" },
  { id: "#cfe3ff", es: "Fría", en: "Cool" },
  { id: "#ffb36b", es: "Vela", en: "Candle" },
];

const QUALITY = [
  { mm: 0.45, es: "Borrador (rápido)", en: "Draft (fast)" },
  { mm: 0.3, es: "Estándar (recomendado)", en: "Standard (recommended)" },
  { mm: 0.2, es: "Alta", en: "High" },
  { mm: 0.15, es: "Máxima (archivos grandes)", en: "Maximum (large files)" },
];

function initialSettings(): LithophaneSettings {
  const shape = SHAPES[0];
  return {
    shapeId: shape.id,
    adjustments: { ...DEFAULT_ADJUSTMENTS },
    crop: { ...DEFAULT_CROP },
    text: { ...DEFAULT_TEXT },
    frame: { ...DEFAULT_FRAME },
    print: { ...DEFAULT_PRINT, widthMm: shape.defaultWidth, heightMm: shape.defaultHeight },
  };
}

/** Icono de la forma generado a partir de la propia máscara */
function ShapeIcon({ shape }: { shape: ShapeDefinition }) {
  const url = useMemo(() => {
    const W = 56, H = 56;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d")!;
    const aspect = shape.defaultWidth / shape.defaultHeight;
    const w = aspect >= 1 ? W - 8 : (H - 8) * aspect, h = aspect >= 1 ? (W - 8) / aspect : H - 8;
    const ox = (W - w) / 2, oy = (H - h) / 2;
    ctx.fillStyle = "#94a3b8";
    if (shape.layout === "flat" || shape.layout === "wave") {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (maskContains(shape.mask, (x + 0.5) / w, 1 - (y + 0.5) / h, aspect)) ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    } else {
      ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 4;
      ctx.beginPath();
      if (shape.layout === "arc") {
        const a = ((shape.arcDegrees || 90) * Math.PI) / 360;
        ctx.arc(W / 2, H * 0.85, W * 0.42, -Math.PI / 2 - a, -Math.PI / 2 + a);
      } else if (shape.layout === "polygon") {
        const n = shape.sides || 6;
        for (let k = 0; k <= n; k++) {
          const ang = (k / n) * Math.PI * 2 + Math.PI / n;
          const px = W / 2 + Math.cos(ang) * 22, py = H / 2 + Math.sin(ang) * 22;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
      } else if (shape.layout === "sphere") {
        ctx.arc(W / 2, H / 2, 22, 0, Math.PI * 2);
        ctx.moveTo(W / 2 - 22, H / 2); ctx.ellipse(W / 2, H / 2, 22, 7, 0, 0, Math.PI * 2);
      } else {
        ctx.ellipse(W / 2, 12, 18, 6, 0, 0, Math.PI * 2);
        ctx.moveTo(W / 2 - 18, 12); ctx.lineTo(W / 2 - 18, H - 12);
        ctx.ellipse(W / 2, H - 12, 18, 6, 0, Math.PI, 0, true);
        ctx.lineTo(W / 2 + 18, 12);
      }
      ctx.stroke();
    }
    return c.toDataURL();
  }, [shape]);
  return <img src={url} alt="" className="h-12 w-12" />;
}

interface SliderRowProps { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void; help?: string }
function SliderRow({ label, value, min, max, step = 1, unit = "", onChange, help }: SliderRowProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <Label className="font-normal" title={help}>{label}</Label>
        <span className="tabular-nums text-muted-foreground">{Number.isInteger(step) ? value : value.toFixed(2)}{unit}</span>
      </div>
      <Slider value={[value]} min={min} max={max} step={step} onValueChange={(v) => onChange(v[0])} />
    </div>
  );
}

export function LithophaneStudio() {
  const { i18n } = useTranslation();
  const es = !i18n.language?.startsWith("en") && !i18n.language?.startsWith("nl");
  const L = (a: string, b: string) => (es ? a : b);
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>("image");
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [source, setSource] = useState<RgbImage | null>(null);
  const [settings, setSettings] = useState<LithophaneSettings>(initialSettings);
  const [lit, setLit] = useState(true);
  const [lightColor, setLightColor] = useState("#ffd9a0");
  const [view, setView] = useState<"lit" | "3d">("lit");
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState<null | "download" | "cart">(null);
  const [prep, setPrep] = useState<PreparedLithophane | null>(null);
  const [previewParts, setPreviewParts] = useState<MeshPart[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const shape = getShape(settings.shapeId);
  const print = settings.print;

  // Configuración de precios (pública) y rol del usuario
  const { data: pricing = DEFAULT_PRICING } = useQuery({
    queryKey: ["lithophane-pricing"],
    queryFn: async () => {
      const { data } = await supabase.from("printing_calculator_settings").select("setting_key, setting_value");
      return pricingFromSettings(data as { setting_key: string; setting_value: unknown }[]);
    },
    staleTime: 10 * 60 * 1000,
  });
  const { data: isAdmin = false } = useQuery({
    queryKey: ["lithophane-is-admin"],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return false;
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", session.user.id);
      return (data || []).some((r) => ["admin", "superadmin"].includes(String(r.role).toLowerCase()));
    },
  });

  const update = useCallback(<K extends keyof LithophaneSettings>(key: K, patch: Partial<LithophaneSettings[K]>) => {
    setSettings((s) => ({ ...s, [key]: { ...(s[key] as object), ...patch } }));
  }, []);

  const handleImage = useCallback(async (dataUrl: string) => {
    try {
      const img = await loadRgbImage(dataUrl);
      setImageSrc(dataUrl);
      setSource(img);
      setStep("adjust");
    } catch (e) {
      toast.error(L("No se pudo leer la imagen", "Could not read the image"));
    }
  }, [es]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectShape = (s: ShapeDefinition) => {
    setSettings((cur) => ({
      ...cur,
      shapeId: s.id,
      frame: { ...cur.frame, enabled: s.defaultFrame ?? cur.frame.enabled },
      print: { ...cur.print, widthMm: s.defaultWidth, heightMm: s.defaultHeight },
    }));
  };

  // Ajustes de vista previa: resolución reducida para que sea instantánea
  const previewSettings = useMemo<LithophaneSettings>(() => ({
    ...settings,
    print: { ...settings.print, resolutionMm: Math.max(settings.print.resolutionMm, settings.print.widthMm / 320, settings.print.heightMm / 320) },
  }), [settings]);

  // Recalcular la vista previa con un pequeño retardo
  useEffect(() => {
    if (!source) return;
    const id = setTimeout(() => {
      const pp = previewSettings.print;
      const { nx, ny } = gridSize(pp);
      const mask = renderTextMask(nx, ny, pp.widthMm, pp.heightMm, previewSettings.text);
      const p = prepareLithophane(source, previewSettings, mask);
      setPrep(p);
    }, 120);
    return () => clearTimeout(id);
  }, [source, previewSettings]);

  // Malla de vista previa (más gruesa) para 3D y para los consumos
  useEffect(() => {
    if (!source || !prep) return;
    const id = setTimeout(() => {
      const coarse: LithophaneSettings = {
        ...previewSettings,
        print: { ...previewSettings.print, resolutionMm: Math.max(previewSettings.print.resolutionMm, print.widthMm / 200, print.heightMm / 200) },
      };
      const { nx, ny } = gridSize(coarse.print);
      const mask = renderTextMask(nx, ny, coarse.print.widthMm, coarse.print.heightMm, coarse.text);
      try {
        setPreviewParts(buildLithophaneParts(prepareLithophane(source, coarse, mask), coarse));
      } catch (e) {
        console.error(e);
      }
    }, 250);
    return () => clearTimeout(id);
  }, [source, prep, previewSettings, print.widthMm, print.heightMm]);

  // Dibujar la vista iluminada
  useEffect(() => {
    if (!prep || !canvasRef.current) return;
    drawLitPreview(canvasRef.current, prep, {
      lit, color: print.colorMode === "cmyk", lightColor, tMin: print.minThicknessMm, tMax: print.maxThicknessMm,
    });
  }, [prep, lit, lightColor, print.colorMode, print.minThicknessMm, print.maxThicknessMm, step, view]);

  const est = useMemo(() => (previewParts.length ? estimate(previewParts, print) : null), [previewParts, print]);
  const price = useMemo(() => (est ? priceLithophane(est, pricing, print.colorMode === "cmyk", quantity) : null), [est, pricing, print.colorMode, quantity]);
  const hist = useMemo(() => (prep ? histogram(prep.gray, 48) : []), [prep]);
  const histMax = Math.max(1, ...hist);

  /** Genera las piezas a resolución final */
  const buildFinal = useCallback(async () => {
    if (!source) throw new Error("no image");
    await new Promise((r) => setTimeout(r, 30)); // dejar pintar el spinner
    const { nx, ny } = gridSize(settings.print);
    const mask = renderTextMask(nx, ny, settings.print.widthMm, settings.print.heightMm, settings.text);
    return buildLithophaneParts(prepareLithophane(source, settings, mask), settings);
  }, [source, settings]);

  const fileBase = `thuis3d_${shape.id}_${Math.round(print.widthMm)}x${Math.round(print.heightMm)}`;
  const canDownload = isAdmin || pricing.allowCustomerDownload;

  const handleDownload = async () => {
    setBusy("download");
    try {
      const parts = await buildFinal();
      const { blob, fileName } = exportParts(parts, fileBase);
      downloadBlob(blob, fileName);
      toast.success(L(`Archivo generado: ${fileName}`, `File generated: ${fileName}`));
    } catch (e) {
      console.error(e);
      toast.error(L("Error al generar el STL", "Error generating STL"));
    } finally {
      setBusy(null);
    }
  };

  const handleAddToCart = async () => {
    if (!price || !est || !imageSrc) return;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      toast.error(L("Inicia sesión para pedir tu litofanía", "Log in to order your lithophane"));
      navigate("/auth");
      return;
    }
    setBusy("cart");
    try {
      const uid = session.user.id;
      const ref = crypto.randomUUID();
      const folder = `lithophany/${uid}/${ref}`;
      const parts = await buildFinal();
      const { blob, fileName } = exportParts(parts, fileBase);
      const previewUrl = canvasRef.current?.toDataURL("image/png");

      const up = async (name: string, data: Blob, type: string) => {
        const path = `${folder}/${name}`;
        const { error } = await supabase.storage.from("lithophany-files").upload(path, data, { contentType: type });
        if (error) throw error;
        return supabase.storage.from("lithophany-files").getPublicUrl(path).data.publicUrl;
      };
      const [originalUrl, previewPublic, stlUrl] = await Promise.all([
        up("original.png", dataUrlToBlob(imageSrc), dataUrlToBlob(imageSrc).type),
        previewUrl ? up("preview.png", dataUrlToBlob(previewUrl), "image/png") : Promise.resolve(null),
        up(fileName, blob, fileName.endsWith(".zip") ? "application/zip" : "model/stl"),
      ]);

      const { data: order, error } = await supabase.from("lithophany_orders").insert({
        user_id: uid,
        lamp_type: shape.id,
        lamp_width_mm: print.widthMm,
        lamp_height_mm: print.heightMm,
        lamp_depth_mm: print.maxThicknessMm,
        original_image_url: originalUrl,
        processed_image_url: previewPublic,
        preview_image_url: previewPublic,
        image_settings: { adjustments: settings.adjustments, crop: settings.crop } as never,
        lamp_custom_settings: { shape: shape.id, text: settings.text, frame: settings.frame, print: settings.print, quantity, estimate: est } as never,
        base_type: print.includeBase && shape.supportsBase ? "standard" : "none",
        base_height_mm: print.baseHeightMm,
        light_hole_diameter_mm: print.ledHoleDiameterMm,
        lithophany_stl_url: stlUrl,
        combined_stl_url: stlUrl,
        calculated_price: price.total,
        notes: notes || null,
        status: "pending",
      }).select("id").single();
      if (error) throw error;

      const cart = JSON.parse(localStorage.getItem("cart") || "[]");
      cart.push({
        id: ref,
        productId: "",
        name: `${L("Litofanía", "Lithophane")} ${es ? shape.nameEs : shape.nameEn} ${Math.round(print.widthMm)}×${Math.round(print.heightMm)} mm${print.colorMode === "cmyk" ? " (color)" : ""}`,
        price: Math.round((price.total / quantity) * 100) / 100,
        quantity,
        customText: `Litofanía ref. ${order.id}`,
        isLithophane: true,
        lithophanyOrderId: order.id,
        tax_enabled: true,
        image: previewPublic,
      });
      localStorage.setItem("cart", JSON.stringify(cart));
      window.dispatchEvent(new Event("storage"));
      toast.success(L("Litofanía añadida al carrito", "Lithophane added to cart"));
      navigate("/carrito");
    } catch (e) {
      console.error(e);
      toast.error(L("No se pudo guardar la litofanía. Inténtalo de nuevo.", "Could not save the lithophane. Please try again."));
    } finally {
      setBusy(null);
    }
  };

  const steps: { id: Step; label: string; icon: typeof Upload; disabled?: boolean }[] = [
    { id: "image", label: L("Imagen", "Image"), icon: Upload },
    { id: "adjust", label: L("Ajustes", "Adjust"), icon: Sliders, disabled: !source },
    { id: "shape", label: L("Forma", "Shape"), icon: Shapes, disabled: !source },
    { id: "text", label: L("Texto y marco", "Text & frame"), icon: Type, disabled: !source },
    { id: "color", label: L("Color", "Color"), icon: Palette, disabled: !source },
    { id: "preview", label: L("Resultado", "Result"), icon: Eye, disabled: !source },
  ];
  const stepIndex = steps.findIndex((s) => s.id === step);
  const goNext = () => { const n = steps[stepIndex + 1]; if (n && !n.disabled) setStep(n.id); };

  const chartData = price ? [
    { name: L("Material", "Material"), value: price.material, color: "hsl(var(--primary))" },
    { name: L("Luz", "Power"), value: price.energy, color: "#f59e0b" },
    { name: L("Máquina", "Machine"), value: price.machine, color: "#64748b" },
    { name: L("Margen", "Margin"), value: price.margin, color: "#a855f7" },
    { name: L("Diseño", "Design"), value: price.baseFee, color: "#0ea5e9" },
    { name: L("Beneficio", "Profit"), value: price.profit, color: "#22c55e" },
  ] : [];

  // ---------- Panel de vista previa (siempre visible en escritorio) ----------
  const previewPanel = (
    <Card className="lg:sticky lg:top-20">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">{L("Vista previa", "Preview")}</CardTitle>
          <div className="flex gap-1">
            <Button size="sm" variant={view === "lit" ? "default" : "outline"} onClick={() => setView("lit")}><Lightbulb className="h-4 w-4" /></Button>
            <Button size="sm" variant={view === "3d" ? "default" : "outline"} onClick={() => setView("3d")}><Box className="h-4 w-4" /></Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {!source ? (
          <div className="flex h-64 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
            {L("Sube una foto para empezar", "Upload a photo to start")}
          </div>
        ) : view === "lit" ? (
          <div className={`flex items-center justify-center rounded-lg p-3 ${lit ? "bg-slate-950" : "bg-slate-200"}`}>
            <canvas ref={canvasRef} className="max-h-[420px] w-full object-contain [image-rendering:auto]" style={{ aspectRatio: `${print.widthMm}/${print.heightMm}` }} />
          </div>
        ) : (
          <Suspense fallback={<div className="flex h-[360px] items-center justify-center"><Loader2 className="h-6 w-6 animate-spin" /></div>}>
            <LithophaneViewer3D parts={previewParts} lit={lit} lightColor={lightColor} />
            <canvas ref={canvasRef} className="hidden" />
          </Suspense>
        )}
        {source && (
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setLit((v) => !v)}>
              {lit ? <LightbulbOff className="mr-1 h-4 w-4" /> : <Lightbulb className="mr-1 h-4 w-4" />}
              {lit ? L("Apagar", "Turn off") : L("Encender", "Turn on")}
            </Button>
            {LIGHT_COLORS.map((c) => (
              <button key={c.id} title={es ? c.es : c.en} onClick={() => setLightColor(c.id)}
                className={`h-6 w-6 rounded-full border-2 ${lightColor === c.id ? "border-primary" : "border-transparent"}`} style={{ background: c.id }} />
            ))}
            {view === "3d" && <span className="text-xs text-muted-foreground">{L("Arrastra para girar · rueda para zoom", "Drag to rotate · wheel to zoom")}</span>}
          </div>
        )}
        {est && price && (
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="flex items-center gap-2 rounded-md bg-muted p-2"><Ruler className="h-4 w-4 text-primary" />{est.bbox.x.toFixed(0)}×{est.bbox.y.toFixed(0)}×{est.bbox.z.toFixed(0)} mm</div>
            <div className="flex items-center gap-2 rounded-md bg-muted p-2"><Weight className="h-4 w-4 text-primary" />{(est.weightG * quantity).toFixed(0)} g · {(est.filamentM * quantity).toFixed(1)} m</div>
            <div className="flex items-center gap-2 rounded-md bg-muted p-2"><Clock className="h-4 w-4 text-primary" />{Math.floor(est.printHours * quantity)} h {Math.round(((est.printHours * quantity) % 1) * 60)} min</div>
            <div className="flex items-center gap-2 rounded-md bg-muted p-2"><Zap className="h-4 w-4 text-primary" />{(est.energyKwh * quantity).toFixed(2)} kWh</div>
            <div className="col-span-2 flex items-center justify-between rounded-md border-2 border-primary/30 bg-primary/5 p-3">
              <span className="font-medium">{L("Precio", "Price")}{quantity > 1 ? ` (${quantity} u.)` : ""}</span>
              <span className="text-2xl font-bold text-primary">€{price.total.toFixed(2)}</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
      <div className="space-y-4 lg:col-span-3">
        <Tabs value={step} onValueChange={(v) => setStep(v as Step)}>
          <TabsList className="grid h-auto w-full grid-cols-3 gap-1 sm:grid-cols-6">
            {steps.map(({ id, label, icon: Icon, disabled }, i) => (
              <TabsTrigger key={id} value={id} disabled={disabled} className="flex flex-col gap-0.5 py-2 text-xs">
                <Icon className="h-4 w-4" />
                <span>{i + 1}. {label}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {/* 1. Imagen */}
          <TabsContent value="image">
            <Card><CardContent className="space-y-4 p-4 sm:p-6">
              <LithophanyImageUploader onImageUpload={handleImage} />
              <div className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
                <p className="mb-1 flex items-center gap-1 font-medium text-foreground"><Info className="h-4 w-4" />{L("Consejos", "Tips")}</p>
                <ul className="list-disc space-y-0.5 pl-5">
                  <li>{L("Fotos nítidas, bien iluminadas y con buen contraste dan los mejores resultados.", "Sharp, well-lit photos with good contrast work best.")}</li>
                  <li>{L("Las caras y los primeros planos funcionan mejor que paisajes muy lejanos.", "Faces and close-ups work better than distant landscapes.")}</li>
                  <li>{L("Mínimo recomendado: 1000 px en el lado corto.", "Recommended minimum: 1000 px on the short side.")}</li>
                </ul>
              </div>
            </CardContent></Card>
          </TabsContent>

          {/* 2. Ajustes */}
          <TabsContent value="adjust">
            <Card><CardContent className="space-y-5 p-4 sm:p-6">
              <div>
                <Label className="mb-2 block">{L("Estilos rápidos", "Quick presets")}</Label>
                <div className="flex flex-wrap gap-2">
                  {PRESETS.map((p) => (
                    <Button key={p.id} size="sm" variant="outline" onClick={() => update("adjustments", { ...DEFAULT_ADJUSTMENTS, ...p.values })}>
                      <Sparkles className="mr-1 h-3 w-3" />{es ? p.es : p.en}
                    </Button>
                  ))}
                  <Button size="sm" variant="ghost" onClick={() => { update("adjustments", DEFAULT_ADJUSTMENTS); update("crop", DEFAULT_CROP); }}>
                    <RefreshCcw className="mr-1 h-3 w-3" />{L("Restablecer", "Reset")}
                  </Button>
                </div>
              </div>

              <div className="space-y-3 rounded-lg border p-3">
                <p className="text-sm font-medium">{L("Encuadre", "Framing")}</p>
                <SliderRow label="Zoom" value={settings.crop.zoom} min={1} max={4} step={0.05} unit="×" onChange={(v) => update("crop", { zoom: v })} />
                <SliderRow label={L("Mover horizontal", "Move horizontal")} value={settings.crop.offsetX} min={-1} max={1} step={0.01} onChange={(v) => update("crop", { offsetX: v })} />
                <SliderRow label={L("Mover vertical", "Move vertical")} value={settings.crop.offsetY} min={-1} max={1} step={0.01} onChange={(v) => update("crop", { offsetY: v })} />
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => update("crop", { rotation: (((settings.crop.rotation + 90) % 360) as 0 | 90 | 180 | 270) })}><RotateCw className="mr-1 h-4 w-4" />90°</Button>
                  <Button size="sm" variant={settings.crop.flipH ? "default" : "outline"} onClick={() => update("crop", { flipH: !settings.crop.flipH })}><FlipHorizontal className="mr-1 h-4 w-4" />{L("Espejo", "Mirror")}</Button>
                  <Button size="sm" variant={settings.crop.flipV ? "default" : "outline"} onClick={() => update("crop", { flipV: !settings.crop.flipV })}><FlipVertical className="mr-1 h-4 w-4" />{L("Voltear", "Flip")}</Button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <SliderRow label={L("Brillo", "Brightness")} value={settings.adjustments.brightness} min={-100} max={100} onChange={(v) => update("adjustments", { brightness: v })} />
                <SliderRow label={L("Contraste", "Contrast")} value={settings.adjustments.contrast} min={-100} max={100} onChange={(v) => update("adjustments", { contrast: v })} />
                <SliderRow label={L("Exposición", "Exposure")} value={settings.adjustments.exposure} min={-2} max={2} step={0.05} onChange={(v) => update("adjustments", { exposure: v })} />
                <SliderRow label="Gamma" value={settings.adjustments.gamma} min={0.3} max={3} step={0.05} onChange={(v) => update("adjustments", { gamma: v })} />
                <SliderRow label={L("Sombras", "Shadows")} value={settings.adjustments.shadows} min={-100} max={100} onChange={(v) => update("adjustments", { shadows: v })} />
                <SliderRow label={L("Altas luces", "Highlights")} value={settings.adjustments.highlights} min={-100} max={100} onChange={(v) => update("adjustments", { highlights: v })} />
                <SliderRow label={L("Nitidez", "Sharpen")} value={settings.adjustments.sharpen} min={0} max={100} onChange={(v) => update("adjustments", { sharpen: v })} />
                <SliderRow label={L("Suavizado", "Blur")} value={settings.adjustments.blur} min={0} max={6} step={0.1} unit=" px" onChange={(v) => update("adjustments", { blur: v })} />
                <SliderRow label={L("Reducir ruido", "Denoise")} value={settings.adjustments.denoise} min={0} max={100} onChange={(v) => update("adjustments", { denoise: v })} />
                <SliderRow label={L("Ecualizar", "Equalize")} value={settings.adjustments.equalize} min={0} max={100} onChange={(v) => update("adjustments", { equalize: v })} />
                <SliderRow label={L("Punto negro", "Black point")} value={settings.adjustments.blackPoint} min={0} max={60} onChange={(v) => update("adjustments", { blackPoint: v })} />
                <SliderRow label={L("Punto blanco", "White point")} value={settings.adjustments.whitePoint} min={40} max={100} onChange={(v) => update("adjustments", { whitePoint: v })} />
                <SliderRow label={L("Viñeta", "Vignette")} value={settings.adjustments.vignette} min={0} max={100} onChange={(v) => update("adjustments", { vignette: v })} />
                <div className="space-y-1.5">
                  <Label className="font-normal">{L("Conversión a grises", "Grayscale")}</Label>
                  <Select value={settings.adjustments.grayscaleMode} onValueChange={(v) => update("adjustments", { grayscaleMode: v as ImageAdjustments["grayscaleMode"] })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="luminance">{L("Luminancia (natural)", "Luminance (natural)")}</SelectItem>
                      <SelectItem value="average">{L("Promedio", "Average")}</SelectItem>
                      <SelectItem value="red">{L("Canal rojo (piel suave)", "Red channel (soft skin)")}</SelectItem>
                      <SelectItem value="green">{L("Canal verde", "Green channel")}</SelectItem>
                      <SelectItem value="blue">{L("Canal azul (cielos)", "Blue channel (skies)")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 text-sm"><Switch checked={settings.adjustments.autoLevels} onCheckedChange={(v) => update("adjustments", { autoLevels: v })} />{L("Niveles automáticos", "Auto levels")}</label>
                <label className="flex items-center gap-2 text-sm"><Switch checked={settings.adjustments.invert} onCheckedChange={(v) => update("adjustments", { invert: v })} />{L("Invertir (negativo)", "Invert (negative)")}</label>
              </div>
              {hist.length > 0 && (
                <div>
                  <p className="mb-1 text-xs text-muted-foreground">{L("Histograma de tonos (oscuro → claro)", "Tone histogram (dark → light)")}</p>
                  <div className="flex h-16 items-end gap-px rounded bg-muted p-1">
                    {hist.map((h, i) => <div key={i} className="flex-1 bg-primary/70" style={{ height: `${(h / histMax) * 100}%` }} />)}
                  </div>
                </div>
              )}
            </CardContent></Card>
          </TabsContent>

          {/* 3. Forma y tamaño */}
          <TabsContent value="shape">
            <Card><CardContent className="space-y-5 p-4 sm:p-6">
              {(["plana", "decorativa", "curva", "lampara"] as const).map((cat) => (
                <div key={cat}>
                  <p className="mb-2 text-sm font-medium">{{ plana: L("Planas", "Flat"), decorativa: L("Siluetas", "Silhouettes"), curva: L("Curvas", "Curved"), lampara: L("Lámparas 360°", "360° lamps") }[cat]}</p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                    {SHAPES.filter((s) => s.category === cat).map((s) => (
                      <button key={s.id} onClick={() => selectShape(s)}
                        className={`flex flex-col items-center gap-1 rounded-lg border-2 p-2 text-center text-xs transition hover:border-primary/60 ${settings.shapeId === s.id ? "border-primary bg-primary/5" : "border-border"}`}>
                        <ShapeIcon shape={s} />
                        <span className="leading-tight">{es ? s.nameEs : s.nameEn}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              <div className="grid gap-4 rounded-lg border p-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>{shape.layout === "cylinder" || shape.layout === "polygon" || shape.layout === "sphere" ? L("Perímetro (mm)", "Circumference (mm)") : L("Ancho (mm)", "Width (mm)")}</Label>
                  <Input type="number" min={40} max={400} value={Math.round(print.widthMm)}
                    onChange={(e) => {
                      const w = Math.min(400, Math.max(40, Number(e.target.value) || 40));
                      update("print", shape.squareOnly ? { widthMm: w, heightMm: w } : { widthMm: w });
                    }} />
                  {(shape.layout === "cylinder" || shape.layout === "sphere") && (
                    <p className="text-xs text-muted-foreground">Ø {(print.widthMm / Math.PI).toFixed(0)} mm</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>{L("Alto (mm)", "Height (mm)")}</Label>
                  <Input type="number" min={30} max={300} value={Math.round(print.heightMm)} disabled={shape.squareOnly}
                    onChange={(e) => update("print", { heightMm: Math.min(300, Math.max(30, Number(e.target.value) || 30)) })} />
                </div>
                <SliderRow label={L("Grosor mínimo (zonas claras)", "Min thickness (light areas)")} value={print.minThicknessMm} min={0.4} max={2} step={0.1} unit=" mm"
                  onChange={(v) => update("print", { minThicknessMm: v, maxThicknessMm: Math.max(print.maxThicknessMm, v + 0.6) })} />
                <SliderRow label={L("Grosor máximo (zonas oscuras)", "Max thickness (dark areas)")} value={print.maxThicknessMm} min={1.5} max={6} step={0.1} unit=" mm"
                  onChange={(v) => update("print", { maxThicknessMm: Math.max(v, print.minThicknessMm + 0.6) })} />
                <div className="space-y-1.5">
                  <Label>{L("Calidad / resolución", "Quality / resolution")}</Label>
                  <Select value={String(print.resolutionMm)} onValueChange={(v) => update("print", { resolutionMm: Number(v) })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{QUALITY.map((q) => <SelectItem key={q.mm} value={String(q.mm)}>{es ? q.es : q.en} · {q.mm} mm</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>{L("Curva de luz", "Light curve")}</Label>
                  <Select value={print.thicknessCurve} onValueChange={(v) => update("print", { thicknessCurve: v as "linear" | "log" })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="log">{L("Logarítmica (más natural)", "Logarithmic (more natural)")}</SelectItem>
                      <SelectItem value="linear">{L("Lineal", "Linear")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <label className="flex items-center gap-2 text-sm"><Switch checked={print.mirror} onCheckedChange={(v) => update("print", { mirror: v })} />{L("Relieve hacia dentro (cara exterior lisa)", "Relief inward (smooth outer face)")}</label>
                {shape.supportsBase && (
                  <label className="flex items-center gap-2 text-sm"><Switch checked={print.includeBase} onCheckedChange={(v) => update("print", { includeBase: v })} />{L("Incluir base / soporte para LED", "Include LED base / stand")}</label>
                )}
                {print.includeBase && shape.supportsBase && (
                  <>
                    <SliderRow label={L("Altura de la base", "Base height")} value={print.baseHeightMm} min={6} max={30} unit=" mm" onChange={(v) => update("print", { baseHeightMm: v })} />
                    {(shape.layout === "cylinder" || shape.layout === "polygon" || shape.layout === "sphere") && (
                      <SliderRow label={L("Agujero para LED (Ø)", "LED hole (Ø)")} value={print.ledHoleDiameterMm} min={8} max={40} unit=" mm" onChange={(v) => update("print", { ledHoleDiameterMm: v })} />
                    )}
                  </>
                )}
              </div>
            </CardContent></Card>
          </TabsContent>

          {/* 4. Texto y marco */}
          <TabsContent value="text">
            <Card><CardContent className="space-y-5 p-4 sm:p-6">
              <div className="space-y-3 rounded-lg border p-3">
                <label className="flex items-center gap-2 font-medium"><Switch checked={settings.text.enabled} onCheckedChange={(v) => update("text", { enabled: v })} />{L("Añadir texto", "Add text")}</label>
                {settings.text.enabled && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label>{L("Texto (hasta 3 líneas)", "Text (up to 3 lines)")}</Label>
                      <Textarea rows={2} maxLength={120} value={settings.text.text} onChange={(e) => update("text", { text: e.target.value })} placeholder={L("Te quiero · 14/02/2027", "Love you · 14/02/2027")} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{L("Tipografía", "Font")}</Label>
                      <Select value={settings.text.font} onValueChange={(v) => update("text", { font: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {["Georgia", "Arial", "Verdana", "Times New Roman", "Courier New", "Brush Script MT", "Impact", "Trebuchet MS"].map((f) => (
                            <SelectItem key={f} value={f}><span style={{ fontFamily: f }}>{f}</span></SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>{L("Posición", "Position")}</Label>
                      <Select value={settings.text.position} onValueChange={(v) => update("text", { position: v as typeof settings.text.position })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="top">{L("Arriba", "Top")}</SelectItem>
                          <SelectItem value="center">{L("Centro", "Center")}</SelectItem>
                          <SelectItem value="bottom">{L("Abajo", "Bottom")}</SelectItem>
                          <SelectItem value="custom">{L("Personalizada", "Custom")}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <SliderRow label={L("Tamaño de letra", "Text size")} value={settings.text.sizeMm} min={4} max={40} unit=" mm" onChange={(v) => update("text", { sizeMm: v })} />
                    {settings.text.position === "custom" && (
                      <SliderRow label={L("Altura del texto", "Text height")} value={settings.text.customY} min={0.05} max={0.95} step={0.01} onChange={(v) => update("text", { customY: v })} />
                    )}
                    <div className="space-y-1.5">
                      <Label>{L("Estilo al encender", "Style when lit")}</Label>
                      <Select value={settings.text.style} onValueChange={(v) => update("text", { style: v as "dark" | "light" })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="dark">{L("Letras oscuras", "Dark letters")}</SelectItem>
                          <SelectItem value="light">{L("Letras luminosas", "Glowing letters")}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col justify-end gap-2">
                      <label className="flex items-center gap-2 text-sm"><Switch checked={settings.text.bold} onCheckedChange={(v) => update("text", { bold: v })} />{L("Negrita", "Bold")}</label>
                      <label className="flex items-center gap-2 text-sm"><Switch checked={settings.text.banner} onCheckedChange={(v) => update("text", { banner: v })} />{L("Banda de fondo (más legible)", "Background band (more legible)")}</label>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-3 rounded-lg border p-3">
                <label className="flex items-center gap-2 font-medium"><Switch checked={settings.frame.enabled} onCheckedChange={(v) => update("frame", { enabled: v })} />{L("Marco / borde", "Frame / border")}</label>
                {settings.frame.enabled && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>{L("Estilo", "Style")}</Label>
                      <Select value={settings.frame.style} onValueChange={(v) => update("frame", { style: v as typeof settings.frame.style })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="solid">{L("Liso", "Solid")}</SelectItem>
                          <SelectItem value="double">{L("Doble línea", "Double line")}</SelectItem>
                          <SelectItem value="dotted">{L("Punteado", "Dotted")}</SelectItem>
                          <SelectItem value="rounded">{L("Redondeado (bisel)", "Rounded (bevel)")}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <SliderRow label={L("Ancho del marco", "Frame width")} value={settings.frame.widthMm} min={1} max={20} step={0.5} unit=" mm" onChange={(v) => update("frame", { widthMm: v })} />
                    <SliderRow label={L("Grosor del marco", "Frame thickness")} value={settings.frame.thicknessMm} min={1} max={8} step={0.1} unit=" mm" onChange={(v) => update("frame", { thicknessMm: v })} />
                    <p className="text-xs text-muted-foreground sm:col-span-2">{L("El marco da rigidez y evita que los bordes finos se rompan. Si es más grueso que la litofanía, sobresale.", "The frame adds stiffness and protects thin edges. If thicker than the lithophane it protrudes.")}</p>
                  </div>
                )}
              </div>
            </CardContent></Card>
          </TabsContent>

          {/* 5. Color */}
          <TabsContent value="color">
            <Card><CardContent className="space-y-4 p-4 sm:p-6">
              <div className="grid gap-3 sm:grid-cols-2">
                {(["mono", "cmyk"] as const).map((m) => (
                  <button key={m} onClick={() => update("print", { colorMode: m })}
                    className={`rounded-lg border-2 p-4 text-left ${print.colorMode === m ? "border-primary bg-primary/5" : "border-border"}`}>
                    <div className="mb-1 flex items-center gap-2 font-medium">
                      {m === "mono" ? <Layers className="h-4 w-4" /> : <Palette className="h-4 w-4" />}
                      {m === "mono" ? L("Clásica (blanco)", "Classic (white)") : L("A color (CMY + blanco)", "Full color (CMY + white)")}
                      {m === "cmyk" && <Badge variant="secondary">{L("Multicolor", "Multicolor")}</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {m === "mono"
                        ? L("Un solo filamento blanco. Tonos en blanco y negro al encenderla.", "Single white filament. Black & white tones when lit.")
                        : L("Capas finas de cian, magenta y amarillo detrás de la litofanía blanca: se ven los colores de la foto al encenderla. Requiere impresora multicolor (AMS/MMU).", "Thin cyan, magenta and yellow layers behind the white lithophane reveal the photo colors when lit. Requires a multicolor printer (AMS/MMU).")}
                    </p>
                  </button>
                ))}
              </div>
              {print.colorMode === "cmyk" && (
                <div className="space-y-3 rounded-lg border p-3">
                  <SliderRow label={L("Grosor máximo de cada capa de color", "Max thickness per color layer")} value={print.colorLayerMaxMm} min={0.2} max={1.2} step={0.05} unit=" mm" onChange={(v) => update("print", { colorLayerMaxMm: v })} />
                  <div className="flex gap-2 text-xs">
                    {[["#00a3e0", L("Cian", "Cyan")], ["#d6007e", "Magenta"], ["#ffd400", L("Amarillo", "Yellow")], ["#f5f5f0", L("Blanco", "White")]].map(([c, n]) => (
                      <span key={n} className="flex items-center gap-1 rounded border px-2 py-1"><span className="h-3 w-3 rounded-full border" style={{ background: c }} />{n}</span>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">{L("Se entrega un ZIP con un STL por color, alineados para cargarlos como un único objeto multipieza. Las litofanías planas a color se imprimen tumbadas.", "You get a ZIP with one STL per color, aligned to load as one multi-part object. Flat color lithophanes print lying down.")}</p>
                </div>
              )}
            </CardContent></Card>
          </TabsContent>

          {/* 6. Resultado */}
          <TabsContent value="preview">
            <Card><CardContent className="space-y-5 p-4 sm:p-6">
              {est && price ? (
                <>
                  {!isAdmin && (
                    <ul className="grid gap-1 text-sm text-muted-foreground sm:grid-cols-2">
                      <li>✓ {L("Impresión en PLA blanco de alta calidad", "High-quality white PLA print")}</li>
                      <li>✓ {L("Revisión manual de tu imagen", "Manual review of your image")}</li>
                      {print.includeBase && shape.supportsBase && <li>✓ {L("Base / soporte incluido", "Base / stand included")}</li>}
                      {print.colorMode === "cmyk" && <li>✓ {L("Impresión multicolor CMY", "CMY multicolor print")}</li>}
                    </ul>
                  )}
                  {isAdmin && <div>
                    <p className="mb-2 text-sm font-medium">{L("Desglose del precio (solo admin)", "Price breakdown (admin only)")}</p>
                    <div className="h-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                          <XAxis type="number" tickFormatter={(v) => `€${v}`} fontSize={11} />
                          <YAxis type="category" dataKey="name" width={70} fontSize={11} />
                          <ChartTooltip formatter={(v: number) => `€${v.toFixed(2)}`} />
                          <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                            {chartData.map((d) => <Cell key={d.name} fill={d.color} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    {price.minimumApplied && <p className="text-xs text-muted-foreground">{L(`Se aplica el precio mínimo de €${pricing.minimumPrice.toFixed(2)} por unidad.`, `Minimum price of €${pricing.minimumPrice.toFixed(2)} per unit applies.`)}</p>}
                  </div>}

                  <div>
                    <p className="mb-2 text-sm font-medium">{L("Consumo por pieza", "Consumption per part")}</p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead><tr className="border-b text-left text-muted-foreground"><th className="py-1">{L("Pieza", "Part")}</th><th className="py-1 text-right">cm³</th><th className="py-1 text-right">g</th></tr></thead>
                        <tbody>
                          {est.perPart.map((p) => (
                            <tr key={p.name} className="border-b last:border-0"><td className="py-1">{p.name.replace(/_/g, " ")}</td><td className="py-1 text-right tabular-nums">{p.volumeCm3.toFixed(1)}</td><td className="py-1 text-right tabular-nums">{p.weightG.toFixed(1)}</td></tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {L(`${est.layers} capas de ${print.layerHeightMm} mm · relleno 100 % · ${est.triangles.toLocaleString()} triángulos en la vista previa. Estimación orientativa: el tiempo real depende de la impresora.`,
                        `${est.layers} layers of ${print.layerHeightMm} mm · 100% infill · ${est.triangles.toLocaleString()} preview triangles. Estimate only: real time depends on the printer.`)}
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>{L("Cantidad", "Quantity")}</Label>
                      <Input type="number" min={1} max={50} value={quantity} onChange={(e) => setQuantity(Math.min(50, Math.max(1, Math.floor(Number(e.target.value) || 1))))} />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label>{L("Notas para el taller (opcional)", "Notes for the workshop (optional)")}</Label>
                      <Textarea rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button size="lg" className="flex-1" disabled={!!busy} onClick={handleAddToCart}>
                      {busy === "cart" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShoppingCart className="mr-2 h-4 w-4" />}
                      {L("Añadir al carrito", "Add to cart")} · €{price.total.toFixed(2)}
                    </Button>
                    {canDownload && (
                      <Button size="lg" variant="outline" disabled={!!busy} onClick={handleDownload}>
                        {busy === "download" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                        {print.colorMode === "cmyk" || (print.includeBase && shape.supportsBase) ? L("Descargar ZIP (STL)", "Download ZIP (STL)") : L("Descargar STL", "Download STL")}
                      </Button>
                    )}
                  </div>
                  {isAdmin && <p className="text-xs text-muted-foreground">{L("Eres administrador: puedes descargar el archivo listo para imprimir.", "You are an admin: you can download the print-ready file.")}</p>}
                </>
              ) : (
                <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />{L("Calculando…", "Calculating…")}</div>
              )}
            </CardContent></Card>
          </TabsContent>
        </Tabs>

        {source && step !== "preview" && (
          <div className="flex justify-end">
            <Button onClick={goNext}>{L("Siguiente", "Next")} →</Button>
          </div>
        )}
      </div>

      <div className="lg:col-span-2">{previewPanel}</div>
    </div>
  );
}

export default LithophaneStudio;
