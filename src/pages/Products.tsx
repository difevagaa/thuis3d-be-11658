import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Search, X, SlidersHorizontal, Package, Hash } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ProductCard } from "@/components/ProductCard";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SEOHead } from "@/components/SEOHead";
import { cn } from "@/lib/utils";

type Row = Record<string, any>;

const Products = () => {
  const { t } = useTranslation("products");
  const [products, setProducts] = useState<Row[]>([]);
  const [categories, setCategories] = useState<Row[]>([]);
  const [materials, setMaterials] = useState<Row[]>([]);
  const [category, setCategory] = useState("all");
  const [material, setMaterial] = useState("all");
  const [maxPrice, setMaxPrice] = useState(0);
  const [priceRange, setPriceRange] = useState<number[]>([0, 0]);
  const [sortBy, setSortBy] = useState("newest");
  const [query, setQuery] = useState("");
  const [code, setCode] = useState("");
  const [codeMode, setCodeMode] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const reloadTimer = useRef<number>();

  const loadData = useCallback(async () => {
    try {
      setFailed(false);
      const { data: { user } } = await supabase.auth.getUser();
      const [p, c, m, r] = await Promise.all([
        supabase.from("products").select("*, product_roles(role), product_images(image_url, display_order)").is("deleted_at", null),
        supabase.from("categories").select("id, name").is("deleted_at", null).order("name"),
        supabase.from("materials").select("id, name").is("deleted_at", null).order("name"),
        user ? supabase.from("user_roles").select("role").eq("user_id", user.id) : Promise.resolve({ data: [] as Row[] }),
      ]);
      if (p.error) throw p.error;
      // Productos con roles asignados solo los ven usuarios con ese rol
      const mine = new Set((r.data || []).map((x: Row) => String(x.role).toLowerCase()));
      const list = (p.data || []).filter((x: Row) => {
        const roles = (x.product_roles || []).map((y: Row) => String(y.role || "").toLowerCase()).filter(Boolean);
        return roles.length === 0 || roles.some((y: string) => mine.has(y));
      });
      setProducts(list);
      setCategories(c.data || []);
      setMaterials(m.data || []);
      const top = Math.max(10, Math.ceil(Math.max(0, ...list.map((x) => Number(x.price) || 0)) / 10) * 10);
      setMaxPrice(top);
      setPriceRange((r) => (r[1] === 0 || r[1] > top ? [0, top] : r));
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    // Recarga en vivo, agrupada para no parpadear con muchas ediciones seguidas
    const schedule = () => { window.clearTimeout(reloadTimer.current); reloadTimer.current = window.setTimeout(loadData, 800); };
    const ch = supabase.channel("products-list")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, schedule)
      .on("postgres_changes", { event: "*", schema: "public", table: "product_images" }, schedule)
      .subscribe();
    return () => { window.clearTimeout(reloadTimer.current); supabase.removeChannel(ch); };
  }, [loadData]);

  const searchByCode = async () => {
    const c = code.trim().toUpperCase();
    if (!c) return toast.error(t("errors.enterCode", "Voer een productcode in"));
    const { data } = await supabase.from("products")
      .select("*, product_images(image_url, display_order)")
      .eq("product_code", c).is("deleted_at", null).maybeSingle();
    if (!data) return toast.error(t("errors.notFoundByCode", "Geen product gevonden met die code"));
    setProducts([data]);
    setCodeMode(true);
  };

  const clearCode = () => { setCode(""); setCodeMode(false); setLoading(true); loadData(); };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (codeMode) return true;
      if (category !== "all" && p.category_id !== category) return false;
      if (material !== "all" && p.material_id !== material) return false;
      const price = Number(p.price) || 0;
      if (priceRange[1] > 0 && (price < priceRange[0] || price > priceRange[1])) return false;
      if (q && !`${p.name ?? ""} ${p.description ?? ""} ${p.product_code ?? ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const by = {
      "price-asc": (a: Row, b: Row) => a.price - b.price,
      "price-desc": (a: Row, b: Row) => b.price - a.price,
      name: (a: Row, b: Row) => String(a.name).localeCompare(String(b.name)),
      newest: (a: Row, b: Row) => +new Date(b.created_at) - +new Date(a.created_at),
    }[sortBy] || (() => 0);
    return [...list].sort(by);
  }, [products, category, material, priceRange, query, sortBy, codeMode]);

  const activeFilters = (category !== "all" ? 1 : 0) + (material !== "all" ? 1 : 0) + (priceRange[1] && (priceRange[0] > 0 || priceRange[1] < maxPrice) ? 1 : 0);
  const reset = () => { setCategory("all"); setMaterial("all"); setPriceRange([0, maxPrice]); setQuery(""); };

  // JSX (no componente interno): así el slider y los selects no se reinician al usarlos
  const filters = (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm font-medium">{t("filters.material")}</p>
        <Select value={material} onValueChange={setMaterial}>
          <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("filters.all")}</SelectItem>
            {materials.map((m) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      {maxPrice > 0 && (
        <div className="space-y-3">
          <p className="text-sm font-medium">{t("filters.priceRange")}: €{priceRange[0]} – €{priceRange[1]}</p>
          <Slider min={0} max={maxPrice} step={maxPrice > 200 ? 10 : 1} value={priceRange} onValueChange={setPriceRange} />
        </div>
      )}
      <Button variant="outline" onClick={reset} className="w-full rounded-full">{t("filters.reset", "Filters wissen")}</Button>
    </div>
  );

  const sortSelect = (
    <Select value={sortBy} onValueChange={setSortBy}>
      <SelectTrigger className="h-10 w-[180px] rounded-full text-sm"><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="newest">{t("sort.newest")}</SelectItem>
        <SelectItem value="price-asc">{t("sort.priceAsc")}</SelectItem>
        <SelectItem value="price-desc">{t("sort.priceDesc")}</SelectItem>
        <SelectItem value="name">{t("sort.name", "Naam A–Z")}</SelectItem>
      </SelectContent>
    </Select>
  );

  return (
    <div className="w-full">
      <SEOHead title={t("title")} description="Ontdek onze 3D-geprinte producten: decoratie, praktische onderdelen en gepersonaliseerde cadeaus." keywords={["3D-geprinte producten", "3D print webshop", "gepersonaliseerde cadeaus"]} />

      {/* Cabecera */}
      <section className="bg-[#f5f5f7] dark:bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-12 pb-8 md:pt-16">
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
            {t("subtitle", "Kant-en-klare ontwerpen, met zorg geprint. Iets anders nodig? Vraag een offerte op maat aan.")}
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchPlaceholder", "Zoek een product…")}
                className="h-12 rounded-full bg-background pl-11 text-base" disabled={codeMode} aria-label={t("searchPlaceholder", "Zoek een product")} />
            </div>
            <div className="flex gap-2">
              <div className="relative">
                <Hash className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === "Enter" && searchByCode()}
                  placeholder={t("searchByCode.placeholder")} className="h-12 w-40 rounded-full bg-background pl-9 font-mono uppercase" disabled={codeMode}
                  aria-label={t("searchByCode.title")} />
              </div>
              {codeMode
                ? <Button onClick={clearCode} variant="secondary" className="h-12 rounded-full px-5"><X className="mr-1 h-4 w-4" />{t("searchByCode.clear")}</Button>
                : <Button onClick={searchByCode} className="h-12 rounded-full px-5">{t("searchByCode.search")}</Button>}
            </div>
          </div>

          {/* Categorías como pastillas */}
          {categories.length > 0 && !codeMode && (
            <div className="mt-6 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
              {[{ id: "all", name: t("filters.all") }, ...categories].map((c) => (
                <button key={c.id} onClick={() => setCategory(c.id)}
                  className={cn("whitespace-nowrap rounded-full border px-4 py-2 text-sm transition-colors",
                    category === c.id ? "border-foreground bg-foreground text-background" : "border-border bg-background hover:border-foreground/40")}>
                  {c.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" className="h-10 rounded-full lg:hidden" disabled={codeMode}>
                  <SlidersHorizontal className="mr-2 h-4 w-4" />{t("filters.title")}{activeFilters > 0 && ` (${activeFilters})`}
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px]">
                <SheetHeader><SheetTitle>{t("filters.title")}</SheetTitle></SheetHeader>
                <div className="mt-6">{filters}</div>
              </SheetContent>
            </Sheet>
            <p className="text-sm text-muted-foreground" aria-live="polite">{visible.length} {t("productsFound")}</p>
          </div>
          {sortSelect}
        </div>

        <div className="flex gap-8">
          <aside className="hidden w-60 shrink-0 lg:block">
            <div className="sticky top-24 rounded-2xl border bg-card p-5">{filters}</div>
          </aside>

          <div className="min-w-0 flex-1">
            {loading ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-5 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="animate-pulse overflow-hidden rounded-2xl border">
                    <div className="aspect-square bg-muted" />
                    <div className="space-y-2 p-3"><div className="h-3 w-3/4 rounded bg-muted" /><div className="h-3 w-1/3 rounded bg-muted" /></div>
                  </div>
                ))}
              </div>
            ) : failed ? (
              <div className="rounded-2xl border p-10 text-center">
                <p className="font-medium">{t("errors.loadData", "De producten konden niet worden geladen.")}</p>
                <Button className="mt-4 rounded-full" onClick={() => { setLoading(true); loadData(); }}>{t("retry", "Opnieuw proberen")}</Button>
              </div>
            ) : visible.length === 0 ? (
              <div className="rounded-2xl border p-10 text-center">
                <Package className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
                <p className="font-medium">{t("noProducts")}</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {(activeFilters > 0 || query) && <Button variant="outline" className="rounded-full" onClick={reset}>{t("filters.reset", "Filters wissen")}</Button>}
                  <Button asChild className="rounded-full"><Link to="/cotizaciones">{t("requestQuote")}</Link></Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-5 xl:grid-cols-4">
                {visible.map((p) => {
                  const imgs = (p.product_images || []) as Row[];
                  const first = imgs.find((i) => i.display_order === 0)?.image_url || imgs[0]?.image_url;
                  return <ProductCard key={p.id} product={p as never} firstImage={first} />;
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Products;
