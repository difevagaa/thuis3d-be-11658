import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, Check, ChevronLeft, Info, Upload } from "lucide-react";
import { SEOHead } from "@/components/SEOHead";
import { Icon, Reveal, Section, Eyebrow, Headline, SiteImage } from "@/components/site/SiteKit";
import { PROCESS, SERVICES, UI, pickLang, tr } from "@/content/siteContent";
import NotFound from "./NotFound";

/** /diensten — resumen de todos los servicios */
export function ServicesIndex() {
  const { i18n } = useTranslation();
  const lang = pickLang(i18n.language);
  const t = (k: keyof typeof UI) => tr(UI[k], lang);
  return (
    <div className="bg-background">
      <SEOHead title={`${t("services")} – Thuis3D`} description={t("servicesText")} />
      <Section className="bg-[#f5f5f7] !pb-14">
        <Reveal className="max-w-3xl">
          <Eyebrow>{t("services")}</Eyebrow>
          <h1 className="text-balance text-5xl font-bold tracking-tight md:text-6xl">{t("servicesTitle")}</h1>
          <p className="mt-5 text-lg text-muted-foreground">{t("servicesText")}</p>
        </Reveal>
      </Section>
      <Section className="!pt-12">
        <div className="grid gap-6 md:grid-cols-2">
          {SERVICES.map((s, i) => (
            <Reveal key={s.slug} delay={(i % 2) * 80}>
              <Link to={`/diensten/${s.slug}`} className="group block overflow-hidden rounded-3xl bg-[#f5f5f7] transition hover:shadow-[0_20px_50px_-20px_rgba(0,0,0,0.25)]">
                <SiteImage name={s.image} alt={tr(s.title, lang)} icon={s.icon} className="aspect-[16/9] w-full" />
                <div className="p-7">
                  <h2 className="text-2xl font-semibold tracking-tight">{tr(s.title, lang)}</h2>
                  <p className="mt-2 text-muted-foreground">{tr(s.short, lang)}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">{t("learnMore")}<ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </Section>
    </div>
  );
}

/** /diensten/:slug — página de un servicio */
export function ServiceDetail() {
  const { slug } = useParams();
  const { i18n } = useTranslation();
  const lang = pickLang(i18n.language);
  const t = (k: keyof typeof UI) => tr(UI[k], lang);
  const s = SERVICES.find((x) => x.slug === slug);
  if (!s) return <NotFound />;
  const others = SERVICES.filter((x) => x.slug !== s.slug).slice(0, 3);

  const List = ({ items, icon }: { items: string[]; icon: "check" | "info" }) => (
    <ul className="space-y-2.5">
      {items.map((it) => (
        <li key={it} className="flex gap-2.5 text-[15px]">
          {icon === "check" ? <Check className="mt-0.5 h-5 w-5 shrink-0 text-primary" /> : <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />}
          <span>{it}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="bg-background">
      <SEOHead title={`${tr(s.title, lang)} – Thuis3D Sint-Niklaas`} description={tr(s.short, lang)} />
      <Section className="bg-[#f5f5f7] !pb-12 !pt-12">
        <Link to="/diensten" className="mb-8 inline-flex items-center gap-1 text-sm font-medium text-primary"><ChevronLeft className="h-4 w-4" />{t("services")}</Link>
        <div className="grid items-center gap-10 md:grid-cols-2">
          <Reveal>
            <span className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-primary shadow-sm"><Icon name={s.icon} className="h-7 w-7" /></span>
            <h1 className="text-balance text-4xl font-bold tracking-tight md:text-6xl">{tr(s.title, lang)}</h1>
            <p className="mt-5 text-lg text-muted-foreground">{tr(s.intro, lang)}</p>
            <Link to="/cotizaciones" className="mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 font-semibold text-primary-foreground hover:brightness-110"><Upload className="h-4 w-4" />{t("ctaQuote")}</Link>
          </Reveal>
          <Reveal delay={120}>
            <SiteImage name={s.image} alt={tr(s.title, lang)} icon={s.icon} label={t("illustrative")} className="aspect-[4/3] w-full rounded-[28px]" />
          </Reveal>
        </div>
      </Section>

      <Section>
        <div className="grid gap-6 md:grid-cols-3">
          <Reveal className="rounded-3xl bg-[#f5f5f7] p-7">
            <h2 className="mb-4 text-xl font-semibold">{t("applications")}</h2>
            <List items={s.applications.map((a) => tr(a, lang))} icon="check" />
          </Reveal>
          <Reveal delay={80} className="rounded-3xl bg-[#f5f5f7] p-7">
            <h2 className="mb-4 text-xl font-semibold">{t("advantages")}</h2>
            <List items={s.advantages.map((a) => tr(a, lang))} icon="check" />
          </Reveal>
          <Reveal delay={160} className="rounded-3xl bg-[#f5f5f7] p-7">
            <h2 className="mb-4 text-xl font-semibold">{t("limitations")}</h2>
            <List items={s.limitations.map((a) => tr(a, lang))} icon="info" />
          </Reveal>
        </div>
        {s.materials.length > 0 && (
          <Reveal className="mt-10">
            <h2 className="mb-4 text-xl font-semibold">{t("materials")}</h2>
            <div className="flex flex-wrap gap-2">{s.materials.map((m) => <span key={m} className="rounded-full border px-4 py-1.5 text-sm font-medium">{m}</span>)}</div>
            <p className="mt-3 text-sm text-muted-foreground">{t("availabilityNote")} <Link to="/materialen" className="font-medium text-primary">{t("materialsCta")} →</Link></p>
          </Reveal>
        )}
      </Section>

      <Section className="bg-[#f5f5f7]">
        <Headline className="mb-10">{t("howToOrder")}</Headline>
        <ol className="grid gap-5 md:grid-cols-4">
          {PROCESS.map((p, i) => (
            <li key={i} className="rounded-3xl bg-white p-6">
              <span className="text-4xl font-bold text-primary/20">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-2 font-semibold">{tr(p.title, lang)}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{tr(p.text, lang)}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section>
        <h2 className="mb-6 text-2xl font-semibold">{t("services")}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {others.map((o) => (
            <Link key={o.slug} to={`/diensten/${o.slug}`} className="flex items-center gap-4 rounded-2xl border p-5 transition hover:border-primary/40 hover:bg-primary/5">
              <Icon name={o.icon} className="h-6 w-6 text-primary" />
              <span className="font-medium">{tr(o.title, lang)}</span>
            </Link>
          ))}
        </div>
      </Section>
    </div>
  );
}
