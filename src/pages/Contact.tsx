import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Mail, MapPin, Phone, Send, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { Reveal, Section, Eyebrow } from "@/components/site/SiteKit";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { pickLang } from "@/content/siteContent";

const TXT = {
  nl: { title: "Neem contact op", text: "Vragen, een speciaal project of een idee zonder 3D-bestand? Stuur ons een bericht.", name: "Naam", email: "E-mail", phone: "Telefoon (optioneel)", subject: "Onderwerp", message: "Bericht", send: "Versturen", sent: "Bedankt! We antwoorden zo snel mogelijk.", error: "Versturen mislukt. Probeer opnieuw of mail ons.", required: "Vul naam, e-mail en bericht in.", privacy: "We gebruiken je gegevens alleen om je vraag te beantwoorden.", quote: "Heb je een 3D-bestand?", quoteCta: "Vraag direct een offerte aan" },
  es: { title: "Contacto", text: "¿Dudas, un proyecto especial o una idea sin archivo 3D? Escríbenos.", name: "Nombre", email: "Email", phone: "Teléfono (opcional)", subject: "Asunto", message: "Mensaje", send: "Enviar", sent: "¡Gracias! Te responderemos lo antes posible.", error: "No se pudo enviar. Inténtalo de nuevo o escríbenos por email.", required: "Rellena nombre, email y mensaje.", privacy: "Solo usamos tus datos para responder a tu consulta.", quote: "¿Tienes un archivo 3D?", quoteCta: "Pide presupuesto directamente" },
  en: { title: "Get in touch", text: "Questions, a special project or an idea without a 3D file? Send us a message.", name: "Name", email: "Email", phone: "Phone (optional)", subject: "Subject", message: "Message", send: "Send", sent: "Thank you! We'll reply as soon as possible.", error: "Sending failed. Try again or email us.", required: "Please fill in name, email and message.", privacy: "We only use your data to answer your question.", quote: "Have a 3D file?", quoteCta: "Request a quote directly" },
};

const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));

export default function Contact() {
  const { i18n } = useTranslation();
  const lang = pickLang(i18n.language);
  const T = TXT[lang];
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "", website: "" });
  const [sending, setSending] = useState(false);
  const [startedAt] = useState(() => Date.now());

  const { data: company } = useQuery({
    queryKey: ["contact-company-info"],
    queryFn: async () => {
      const { data } = await supabase.from("site_customization").select("company_phone, company_address, legal_email").order("updated_at", { ascending: false }).limit(1).maybeSingle();
      return data;
    },
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Antispam: campo oculto rellenado o envío en menos de 3 s → se ignora en silencio
    if (form.website || Date.now() - startedAt < 3000) { toast.success(T.sent); return; }
    if (!form.name.trim() || !/^\S+@\S+\.\S+$/.test(form.email) || form.message.trim().length < 5) { toast.error(T.required); return; }
    setSending(true);
    try {
      const body = [
        form.subject.trim() ? `<b>${esc(form.subject.trim())}</b><br><br>` : "",
        esc(form.message.trim().slice(0, 4000)).replace(/\n/g, "<br>"),
        form.phone.trim() ? `<br><br>📞 ${esc(form.phone.trim())}` : "",
      ].join("");
      const { error } = await supabase.functions.invoke("send-admin-notification", {
        body: { type: "message", subject: `Contact: ${form.subject.trim() || form.name.trim()}`.slice(0, 120), message: body, customer_name: esc(form.name.trim()), customer_email: esc(form.email.trim()) },
      });
      if (error) throw error;
      toast.success(T.sent);
      setForm({ name: "", email: "", phone: "", subject: "", message: "", website: "" });
    } catch (err) {
      console.error(err);
      toast.error(T.error);
    } finally {
      setSending(false);
    }
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="bg-background">
      <SEOHead title={`${T.title} – Thuis3D Sint-Niklaas`} description={T.text} />
      <Section className="bg-[#f5f5f7]">
        <div className="grid gap-12 md:grid-cols-5">
          <Reveal className="md:col-span-2">
            <Eyebrow>Thuis3D</Eyebrow>
            <h1 className="text-balance text-4xl font-bold tracking-tight md:text-5xl">{T.title}</h1>
            <p className="mt-5 text-lg text-muted-foreground">{T.text}</p>
            <div className="mt-8 space-y-3 text-[15px]">
              {company?.legal_email && <a href={`mailto:${company.legal_email}`} className="flex items-center gap-3 hover:text-primary"><Mail className="h-5 w-5 text-primary" />{company.legal_email}</a>}
              {company?.company_phone && <a href={`tel:${company.company_phone.replace(/\s/g, "")}`} className="flex items-center gap-3 hover:text-primary"><Phone className="h-5 w-5 text-primary" />{company.company_phone}</a>}
              <p className="flex items-center gap-3"><MapPin className="h-5 w-5 text-primary" />{company?.company_address || "Sint-Niklaas, België"}</p>
            </div>
            <div className="mt-10 rounded-3xl bg-white p-6">
              <p className="font-semibold">{T.quote}</p>
              <Link to="/cotizaciones" className="mt-3 inline-flex items-center gap-2 font-semibold text-primary"><Upload className="h-4 w-4" />{T.quoteCta}</Link>
            </div>
          </Reveal>
          <Reveal delay={100} className="md:col-span-3">
            <form onSubmit={submit} className="space-y-4 rounded-3xl bg-white p-6 shadow-sm md:p-8" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5"><Label htmlFor="c-name">{T.name} *</Label><Input id="c-name" autoComplete="name" maxLength={120} value={form.name} onChange={set("name")} required /></div>
                <div className="space-y-1.5"><Label htmlFor="c-email">{T.email} *</Label><Input id="c-email" type="email" autoComplete="email" maxLength={160} value={form.email} onChange={set("email")} required /></div>
                <div className="space-y-1.5"><Label htmlFor="c-phone">{T.phone}</Label><Input id="c-phone" type="tel" autoComplete="tel" maxLength={40} value={form.phone} onChange={set("phone")} /></div>
                <div className="space-y-1.5"><Label htmlFor="c-subject">{T.subject}</Label><Input id="c-subject" maxLength={120} value={form.subject} onChange={set("subject")} /></div>
              </div>
              {/* campo trampa para bots (invisible para personas) */}
              <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} className="hidden" aria-hidden="true" />
              <div className="space-y-1.5"><Label htmlFor="c-message">{T.message} *</Label><Textarea id="c-message" rows={6} maxLength={4000} value={form.message} onChange={set("message")} required /></div>
              <p className="text-xs text-muted-foreground">{T.privacy} <Link to="/legal/privacy" className="underline">Privacy</Link></p>
              <button type="submit" disabled={sending} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 font-semibold text-primary-foreground transition hover:brightness-110 disabled:opacity-60 sm:w-auto">
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}{T.send}
              </button>
            </form>
          </Reveal>
        </div>
      </Section>
    </div>
  );
}
