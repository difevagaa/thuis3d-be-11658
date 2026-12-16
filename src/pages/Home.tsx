import { lazyRetry } from "@/lib/lazyRetry";
import { lazy, Suspense, useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ChevronRight, Upload, Lightbulb, Mail, Phone, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Icon, Reveal, Section, Eyebrow, Headline, SiteImage } from "@/components/site/SiteKit";
import { ADVANTAGES, FAQ, MATERIALS, PROCESS, SERVICES, UI, pickLang, tr } from "@/content/siteContent";

interface FeaturedProduct {
  id: string;
  name: string;
  price: number | null;
  product_code?: string | null;
  product_images?: { image_url: string; display_order: number | null }[];
}

// Portada alternativa hecha con el Constructor de páginas (Admin → Contenido → Portada)
const HomeBuilder = lazyRetry(() => import("@/components/HomeBuilder"));

const Home = () => {
  const { data: layout } = useQuery({
    queryKey: ["home-layout"],
    queryFn: async () => {
      const { data } = await supabase.from("site_settings").select("setting_value").eq("setting_key", "home_layout").maybeSingle();
      return (data?.setting_value as string) || "design";
    },
    staleTime: 5 * 60 * 1000,
  });
  if (layout === "builder") {
    return <Suspense fallback={<div className="min-h-screen" />}><HomeBuilder /></Suspense>;
  }
  return <HomeDesign />;
};

const HomeDesign = () => {
  const { i18n } = useTranslation();
  // Enlaces como /#faq: bajar a la sección al abrir la portada
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const timer = setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }), 300);
    return () => clearTimeout(timer);
  }, []);
  const lang = pickLang(i18n.language);
  const t = (k: keyof typeof UI) => tr(UI[k], lang);

  // Productos destacados reales (si no hay, la sección no aparece)
  const { data: products = [] } = useQuery({
    queryKey: ["home-featured-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, price, product_code, product_images(image_url, display_order)")
        .is("deleted_at", null)
        .eq("is_featured", true)
        .order("created_at", { ascending: false })
        .limit(8);
      if (error) throw error;
      return (data || []) as FeaturedProduct[];
    },
    staleTime: 5 * 60 * 1000,
  });

  // Datos de contacto reales desde el admin (no se inventan)
  const { data: company } = useQuery({
    queryKey: ["home-company-info"],
    queryFn: async () => {
      const { data } = await supabase
        .from("site_customization")
        .select("company_phone, company_address, legal_email, company_name")
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
    staleTime: 10 * 60 * 1000,
  });

  const [heroL1, heroL2] = t("heroTitle").split("\n");

  return (
    <div className="bg-background text-foreground antialiased">
      <SEOHead
        title={lang === "nl" ? "3D printen op maat in Sint-Niklaas" : lang === "es" ? "Impresión 3D a medida en Sint-Niklaas" : "Custom 3D printing in Sint-Niklaas"}
        description={t("heroText")}
        keywords={["3D printen Sint-Niklaas", "3D printing België", "3D printservice", "3D printen op maat", "3D prototypes", "3D onderdelen", "gepersonaliseerde 3D prints", "lithophane lamp"]}
      />

      {/* HERO */}
      <section className="relative overflow-hidden bg-surface px-5 pb-10 pt-16 sm:px-8 md:pt-24">
        <div className="mx-auto max-w-6xl text-center">
          <Reveal>
            <p className="mb-4 text-sm font-semibold text-primary md:text-base">{t("heroEyebrow")}</p>
            <h1 className="mx-auto max-w-4xl text-balance text-5xl font-bold leading-[1.05] tracking-tight md:text-7xl">
              {heroL1}
              <span className="block bg-gradient-to-r from-primary via-[#5e5ce6] to-[#bf5af2] bg-clip-text text-transparent">{heroL2}</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground md:text-xl">{t("heroText")}</p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/cotizaciones" className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-base font-semibold text-primary-foreground shadow-sm transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                <Upload className="h-4 w-4" />{t("ctaQuote")}
              </Link>
              <Link to="/productos" className="inline-flex items-center gap-1 rounded-full px-6 py-3.5 text-base font-semibold text-primary transition hover:bg-primary/5">
                {t("ctaProducts")}<ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>
          <Reveal delay={150} className="mt-12 md:mt-16">
            <SiteImage name="hero.jpg" priority alt={t("heroEyebrow")} icon="Layers" label={t("illustrative")}
              className="mx-auto aspect-[16/9] w-full max-w-5xl rounded-[28px] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.35)]" />
          </Reveal>
        </div>
      </section>

      {/* SERVICIOS */}
      <Section id="diensten">
        <Reveal className="mb-12 max-w-3xl">
          <Eyebrow>{t("services")}</Eyebrow>
          <Headline>{t("servicesTitle")}</Headline>
          <p className="mt-4 text-lg text-muted-foreground">{t("servicesText")}</p>
        </Reveal>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s, i) => (
            <Reveal key={s.slug} delay={(i % 3) * 80}>
              <Link to={`/diensten/${s.slug}`} className="group flex h-full flex-col rounded-3xl bg-surface p-7 transition duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-[0_20px_50px_-20px_rgba(0,0,0,0.25)]">
                <span className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-primary shadow-sm group-hover:bg-primary group-hover:text-white">
                  <Icon name={s.icon} className="h-6 w-6" />
                </span>
                <h3 className="text-xl font-semibold tracking-tight">{tr(s.title, lang)}</h3>
                <p className="mt-2 flex-1 text-[15px] leading-relaxed text-muted-foreground">{tr(s.short, lang)}</p>
                <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                  {t("learnMore")}<ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* LITOFANÍAS (bloque oscuro) */}
      <section className="bg-black px-5 py-20 text-white sm:px-8 md:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-2">
          <Reveal>
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-amber-300">{t("lithoEyebrow")}</p>
            <h2 className="text-balance text-4xl font-bold tracking-tight md:text-5xl">{t("lithoTitle")}</h2>
            <p className="mt-5 text-lg text-white/70">{t("lithoText")}</p>
            <Link to="/litofanias" className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 font-semibold text-black transition hover:bg-white/90">
              <Lightbulb className="h-4 w-4" />{t("lithoCta")}
            </Link>
          </Reveal>
          <Reveal delay={120}>
            <SiteImage name="lithophane.jpg" alt={t("lithoTitle")} icon="Lightbulb" label={t("illustrative")}
              className="aspect-[4/3] w-full rounded-[28px] !bg-none bg-gradient-to-br from-amber-200/30 via-orange-400/20 to-black shadow-[0_0_120px_-20px_rgba(251,191,36,0.45)]" />
          </Reveal>
        </div>
      </section>

      {/* PRODUCTOS DESTACADOS (solo si existen) */}
      {products.length > 0 && (
        <Section className="bg-surface">
          <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <Headline>{t("featured")}</Headline>
            <Link to="/productos" className="inline-flex items-center gap-1 font-semibold text-primary">{t("allProducts")}<ChevronRight className="h-4 w-4" /></Link>
          </Reveal>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {products.map((p) => {
              const img = [...(p.product_images || [])].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))[0]?.image_url;
              return (
                <Link key={p.id} to={`/producto/${p.id}`} className="group overflow-hidden rounded-3xl bg-card transition hover:shadow-[0_20px_50px_-25px_rgba(0,0,0,0.3)]">
                  <div className="aspect-square overflow-hidden bg-surface">
                    {img ? <img src={img} alt={p.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                      : <div className="flex h-full items-center justify-center"><Icon name="Box" className="h-10 w-10 text-slate-300" /></div>}
                  </div>
                  <div className="p-4">
                    <p className="line-clamp-2 font-semibold leading-snug">{p.name}</p>
                    {p.price != null && <p className="mt-1 text-sm text-muted-foreground">€ {Number(p.price).toFixed(2)}</p>}
                  </div>
                </Link>
              );
            })}
          </div>
        </Section>
      )}

      {/* VENTAJAS */}
      <Section>
        <Reveal className="mb-12 text-center"><Headline>{t("whyTitle")}</Headline></Reveal>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {ADVANTAGES.map((a, i) => (
            <Reveal key={i} delay={i * 80} className="text-center">
              <span className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary"><Icon name={a.icon} className="h-6 w-6" /></span>
              <h3 className="text-lg font-semibold">{tr(a.title, lang)}</h3>
              <p className="mt-2 text-[15px] text-muted-foreground">{tr(a.text, lang)}</p>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* PROCESO */}
      <Section className="bg-surface">
        <Reveal className="mb-12"><Headline>{t("processTitle")}</Headline></Reveal>
        <ol className="grid gap-5 md:grid-cols-4">
          {PROCESS.map((p, i) => (
            <Reveal key={i} delay={i * 80}>
              <li className="h-full rounded-3xl bg-white p-7">
                <span className="text-5xl font-bold text-primary/20">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 text-lg font-semibold">{tr(p.title, lang)}</h3>
                <p className="mt-2 text-[15px] text-muted-foreground">{tr(p.text, lang)}</p>
              </li>
            </Reveal>
          ))}
        </ol>
        <div className="mt-10 text-center">
          <Link to="/cotizaciones" className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 font-semibold text-primary-foreground hover:brightness-110"><Upload className="h-4 w-4" />{t("ctaQuote")}</Link>
        </div>
      </Section>

      {/* MATERIALES */}
      <Section>
        <div className="grid items-center gap-12 md:grid-cols-2">
          <Reveal>
            <Eyebrow>{t("materials")}</Eyebrow>
            <Headline>{t("materialsTitle")}</Headline>
            <div className="mt-8 flex flex-wrap gap-2">
              {MATERIALS.map((m) => <span key={m.name} className="rounded-full border px-4 py-1.5 text-sm font-medium">{m.name}</span>)}
            </div>
            <p className="mt-4 text-sm text-muted-foreground">{t("availabilityNote")}</p>
            <Link to="/materialen" className="mt-8 inline-flex items-center gap-1 font-semibold text-primary">{t("materialsCta")}<ChevronRight className="h-4 w-4" /></Link>
          </Reveal>
          <Reveal delay={120}>
            <SiteImage name="materials.jpg" alt={t("materials")} icon="Palette" label={t("illustrative")} className="aspect-[4/3] w-full rounded-[28px]" />
          </Reveal>
        </div>
      </Section>

      {/* FAQ */}
      <Section id="faq" className="bg-surface scroll-mt-20">
        <Reveal className="mx-auto max-w-3xl">
          <Headline className="mb-8 text-center">{t("faqTitle")}</Headline>
          <Accordion type="single" collapsible className="rounded-3xl bg-white px-6">
            {FAQ.map((f, i) => (
              <AccordionItem key={i} value={`f${i}`} className={i === FAQ.length - 1 ? "border-b-0" : ""}>
                <AccordionTrigger className="text-left text-base font-semibold">{tr(f.q, lang)}</AccordionTrigger>
                <AccordionContent className="text-[15px] leading-relaxed text-muted-foreground">{tr(f.a, lang)}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </Section>

      {/* CONTACTO */}
      <Section>
        <Reveal className="rounded-[32px] bg-gradient-to-br from-primary to-[#5e5ce6] px-8 py-14 text-center text-white md:px-16">
          <h2 className="text-balance text-4xl font-bold tracking-tight md:text-5xl">{t("contactTitle")}</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-white/80">{t("contactText")}</p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/cotizaciones" className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 font-semibold text-primary hover:bg-white/90"><Upload className="h-4 w-4" />{t("ctaQuote")}</Link>
            <Link to="/contact" className="inline-flex items-center gap-2 rounded-full border border-white/40 px-7 py-3.5 font-semibold text-white hover:bg-white/10"><Mail className="h-4 w-4" />{t("contactUs")}</Link>
          </div>
          {(company?.company_phone || company?.legal_email || company?.company_address) && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-white/85">
              {company?.legal_email && <a href={`mailto:${company.legal_email}`} className="inline-flex items-center gap-1.5 hover:underline"><Mail className="h-4 w-4" />{company.legal_email}</a>}
              {company?.company_phone && <a href={`tel:${company.company_phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 hover:underline"><Phone className="h-4 w-4" />{company.company_phone}</a>}
              {company?.company_address && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" />{company.company_address}</span>}
            </div>
          )}
        </Reveal>
      </Section>
    </div>
  );
};

export default Home;
