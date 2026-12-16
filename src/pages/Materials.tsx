import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Upload } from "lucide-react";
import { SEOHead } from "@/components/SEOHead";
import { Reveal, Section, Eyebrow, SiteImage } from "@/components/site/SiteKit";
import { MATERIALS, UI, pickLang, tr } from "@/content/siteContent";

function Dots({ value }: { value: number }) {
  return (
    <span className="inline-flex gap-1" aria-label={`${value}/5`}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} className={`h-2 w-5 rounded-full ${i <= value ? "bg-primary" : "bg-slate-200"}`} />)}
    </span>
  );
}

/** /materialen — comparador de materiales */
export default function Materials() {
  const { i18n } = useTranslation();
  const lang = pickLang(i18n.language);
  const t = (k: keyof typeof UI) => tr(UI[k], lang);
  const metrics = [["strength", "strength"], ["flexibility", "flexibility"], ["heat", "heat"], ["detail", "detail"]] as const;

  return (
    <div className="bg-background">
      <SEOHead title={`${t("materials")} – Thuis3D`} description={t("materialsTitle")} />
      <Section className="bg-[#f5f5f7] !pb-12">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <Reveal>
            <Eyebrow>{t("materials")}</Eyebrow>
            <h1 className="text-balance text-4xl font-bold tracking-tight md:text-6xl">{t("materialsTitle")}</h1>
            <p className="mt-5 text-muted-foreground">{t("availabilityNote")}</p>
          </Reveal>
          <Reveal delay={120}><SiteImage name="materials.jpg" alt={t("materials")} icon="Palette" label={t("illustrative")} className="aspect-[4/3] w-full rounded-[28px]" /></Reveal>
        </div>
      </Section>

      <Section className="!pt-12">
        {/* Tabla en escritorio */}
        <div className="hidden overflow-hidden rounded-3xl border md:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#f5f5f7] text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-4">{t("materials")}</th>
                {metrics.map(([k]) => <th key={k} className="p-4">{t(k)}</th>)}
                <th className="p-4">{t("finish")}</th>
                <th className="p-4">{t("uses")}</th>
                <th className="p-4">{t("limits")}</th>
              </tr>
            </thead>
            <tbody>
              {MATERIALS.map((m) => (
                <tr key={m.name} className="border-t align-top">
                  <td className="p-4 text-base font-semibold">{m.name}</td>
                  {metrics.map(([k]) => <td key={k} className="p-4"><Dots value={m[k]} /></td>)}
                  <td className="p-4 text-muted-foreground">{tr(m.finish, lang)}</td>
                  <td className="p-4">{tr(m.uses, lang)}</td>
                  <td className="p-4 text-muted-foreground">{tr(m.limits, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Tarjetas en móvil */}
        <div className="grid gap-4 md:hidden">
          {MATERIALS.map((m) => (
            <div key={m.name} className="rounded-3xl bg-[#f5f5f7] p-6">
              <h2 className="text-xl font-semibold">{m.name}</h2>
              <div className="mt-4 space-y-2">
                {metrics.map(([k]) => <div key={k} className="flex items-center justify-between text-sm"><span>{t(k)}</span><Dots value={m[k]} /></div>)}
              </div>
              <p className="mt-4 text-sm"><b>{t("uses")}:</b> {tr(m.uses, lang)}</p>
              <p className="mt-1 text-sm text-muted-foreground"><b>{t("limits")}:</b> {tr(m.limits, lang)}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 text-center">
          <Link to="/cotizaciones" className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 font-semibold text-primary-foreground hover:brightness-110"><Upload className="h-4 w-4" />{t("ctaQuote")}</Link>
        </div>
      </Section>
    </div>
  );
}
