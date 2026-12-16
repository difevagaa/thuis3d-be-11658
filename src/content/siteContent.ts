// Contenido editorial de Thuis3D (neerlandés principal, español e inglés).
// Sin precios ni datos comerciales inventados: precios y disponibilidad vienen de la base de datos / el admin.

export type Lang = "nl" | "es" | "en";
export type T3 = Record<Lang, string>;

export const pickLang = (lng?: string | null): Lang => {
  const l = (lng || "nl").slice(0, 2);
  return l === "es" || l === "en" ? l : "nl";
};
export const tr = (v: T3, lang: Lang) => v[lang] || v.nl;

export const IMG = (name: string) => `images/site/${name}`;

// ---------------------------------------------------------------- Servicios
export interface Service {
  slug: string;
  icon: string; // nombre de icono lucide
  image?: string;
  title: T3;
  short: T3;
  intro: T3;
  applications: T3[];
  materials: string[];
  advantages: T3[];
  limitations: T3[];
}

export const SERVICES: Service[] = [
  {
    slug: "fdm-printen", icon: "Layers", image: "hero.jpg",
    title: { nl: "FDM 3D-printen", es: "Impresión 3D FDM", en: "FDM 3D printing" },
    short: { nl: "Sterke, betaalbare onderdelen in tientallen kunststoffen en kleuren.", es: "Piezas resistentes y asequibles en decenas de plásticos y colores.", en: "Strong, affordable parts in dozens of plastics and colours." },
    intro: { nl: "Bij FDM (Fused Deposition Modeling) wordt kunststof laag voor laag gesmolten en opgebouwd. Het is de meest veelzijdige techniek voor functionele onderdelen, decoratie en grotere stukken.", es: "En FDM (modelado por deposición fundida) el plástico se funde y se construye capa a capa. Es la técnica más versátil para piezas funcionales, decoración y piezas grandes.", en: "FDM (Fused Deposition Modeling) melts and deposits plastic layer by layer. It is the most versatile technique for functional parts, decor and larger pieces." },
    applications: [
      { nl: "Functionele onderdelen en houders", es: "Piezas funcionales y soportes", en: "Functional parts and mounts" },
      { nl: "Decoratie en cadeaus", es: "Decoración y regalos", en: "Decor and gifts" },
      { nl: "Behuizingen en prototypes", es: "Carcasas y prototipos", en: "Enclosures and prototypes" },
    ],
    materials: ["PLA", "PETG", "ABS", "ASA", "TPU", "Nylon"],
    advantages: [
      { nl: "Lage kostprijs per stuk", es: "Bajo coste por pieza", en: "Low cost per part" },
      { nl: "Grote keuze aan kleuren en materialen", es: "Gran variedad de colores y materiales", en: "Wide choice of colours and materials" },
      { nl: "Geschikt voor grotere objecten", es: "Apto para objetos grandes", en: "Suitable for larger objects" },
    ],
    limitations: [
      { nl: "Zichtbare laaglijnen (afwerking mogelijk)", es: "Líneas de capa visibles (se pueden acabar)", en: "Visible layer lines (finishing possible)" },
      { nl: "Minder fijn detail dan hars", es: "Menos detalle fino que la resina", en: "Less fine detail than resin" },
    ],
  },
  {
    slug: "sla-hars", icon: "Droplets", image: "sla.jpg",
    title: { nl: "SLA / harsprinten", es: "Impresión SLA / resina", en: "SLA / resin printing" },
    short: { nl: "Extreem fijne details en gladde oppervlakken voor miniaturen en modellen.", es: "Detalle extremo y superficies lisas para miniaturas y modelos.", en: "Extremely fine detail and smooth surfaces for miniatures and models." },
    intro: { nl: "Bij harsprinten hardt een lichtbron vloeibare hars uit tot een zeer gedetailleerd object. Ideaal wanneer precisie en een glad oppervlak belangrijk zijn.", es: "En la impresión con resina una fuente de luz endurece resina líquida y crea objetos de gran detalle. Ideal cuando importan la precisión y la superficie lisa.", en: "Resin printing cures liquid resin with light into highly detailed objects. Ideal when precision and a smooth surface matter." },
    applications: [
      { nl: "Miniaturen en figuren", es: "Miniaturas y figuras", en: "Miniatures and figurines" },
      { nl: "Juwelen- en designmodellen", es: "Modelos de joyería y diseño", en: "Jewellery and design models" },
      { nl: "Kleine precisieonderdelen", es: "Piezas pequeñas de precisión", en: "Small precision parts" },
    ],
    materials: ["Standaard hars", "Taaie hars"],
    advantages: [
      { nl: "Zeer hoge resolutie", es: "Resolución muy alta", en: "Very high resolution" },
      { nl: "Glad oppervlak", es: "Superficie lisa", en: "Smooth surface" },
    ],
    limitations: [
      { nl: "Kleiner bouwvolume", es: "Volumen de impresión menor", en: "Smaller build volume" },
      { nl: "Minder geschikt voor buitengebruik", es: "Menos apta para exterior", en: "Less suitable for outdoor use" },
    ],
  },
  {
    slug: "prototyping", icon: "Rocket", image: "prototype.jpg",
    title: { nl: "Rapid prototyping", es: "Prototipado rápido", en: "Rapid prototyping" },
    short: { nl: "Van CAD-bestand naar tastbaar prototype, snel en iteratief.", es: "Del archivo CAD al prototipo físico, rápido e iterativo.", en: "From CAD file to physical prototype, fast and iterative." },
    intro: { nl: "Test vorm, pasvorm en functie voordat je investeert in productie. We printen je ontwerp en passen het samen met jou aan.", es: "Prueba forma, encaje y función antes de invertir en producción. Imprimimos tu diseño y lo ajustamos contigo.", en: "Test form, fit and function before investing in production. We print your design and iterate with you." },
    applications: [
      { nl: "Productontwikkeling", es: "Desarrollo de producto", en: "Product development" },
      { nl: "Pasvormtesten", es: "Pruebas de encaje", en: "Fit testing" },
      { nl: "Presentatiemodellen", es: "Modelos de presentación", en: "Presentation models" },
    ],
    materials: ["PLA", "PETG", "Hars"],
    advantages: [
      { nl: "Snelle iteraties", es: "Iteraciones rápidas", en: "Fast iterations" },
      { nl: "Geen matrijskosten", es: "Sin coste de moldes", en: "No tooling costs" },
    ],
    limitations: [
      { nl: "Eigenschappen kunnen afwijken van spuitgietwerk", es: "Las propiedades pueden diferir de la inyección", en: "Properties may differ from injection moulding" },
    ],
  },
  {
    slug: "technische-onderdelen", icon: "Cog", image: "technical.jpg",
    title: { nl: "Technische onderdelen", es: "Piezas técnicas", en: "Technical parts" },
    short: { nl: "Maatvaste onderdelen voor machines, installaties en projecten.", es: "Piezas precisas para máquinas, instalaciones y proyectos.", en: "Accurate parts for machines, installations and projects." },
    intro: { nl: "Tandwielen, beugels, behuizingen en adapters in technische kunststoffen, met aandacht voor toleranties en sterkte.", es: "Engranajes, soportes, carcasas y adaptadores en plásticos técnicos, cuidando tolerancias y resistencia.", en: "Gears, brackets, housings and adapters in engineering plastics, with attention to tolerances and strength." },
    applications: [
      { nl: "Tandwielen en mechanische delen", es: "Engranajes y piezas mecánicas", en: "Gears and mechanical parts" },
      { nl: "Bevestigingen en beugels", es: "Fijaciones y soportes", en: "Fixings and brackets" },
      { nl: "Mallen en hulpstukken", es: "Plantillas y utillaje", en: "Jigs and fixtures" },
    ],
    materials: ["PETG", "ABS", "ASA", "Nylon"],
    advantages: [
      { nl: "Sterk en licht", es: "Resistente y ligero", en: "Strong and light" },
      { nl: "Ook in kleine aantallen", es: "También en pequeñas cantidades", en: "Also in small quantities" },
    ],
    limitations: [
      { nl: "Niet geschikt voor zeer hoge temperaturen of belasting", es: "No apto para temperaturas o cargas muy altas", en: "Not suitable for very high temperatures or loads" },
    ],
  },
  {
    slug: "vervangonderdelen", icon: "Wrench", image: "spare.jpg",
    title: { nl: "Vervangonderdelen", es: "Piezas de sustitución", en: "Spare parts" },
    short: { nl: "Kapot onderdeel? Wij maken het opnieuw, ook zonder origineel ontwerp.", es: "¿Pieza rota? La fabricamos de nuevo, incluso sin diseño original.", en: "Broken part? We remake it, even without an original design." },
    intro: { nl: "Stuur een foto, afmetingen of het kapotte stuk zelf. We modelleren het onderdeel na en printen een duurzame vervanging.", es: "Envía una foto, las medidas o la pieza rota. Modelamos la pieza y fabricamos un recambio duradero.", en: "Send a photo, measurements or the broken piece. We remodel the part and print a durable replacement." },
    applications: [
      { nl: "Huishoudtoestellen", es: "Electrodomésticos", en: "Household appliances" },
      { nl: "Meubelonderdelen", es: "Piezas de muebles", en: "Furniture parts" },
      { nl: "Klemmen, knoppen en dopjes", es: "Clips, mandos y tapones", en: "Clips, knobs and caps" },
    ],
    materials: ["PETG", "ABS", "Nylon", "TPU"],
    advantages: [
      { nl: "Duurzaam: repareren in plaats van vervangen", es: "Sostenible: reparar en vez de tirar", en: "Sustainable: repair instead of replace" },
      { nl: "Onderdelen die niet meer verkrijgbaar zijn", es: "Piezas que ya no se venden", en: "Parts that are no longer available" },
    ],
    limitations: [
      { nl: "Niet voor veiligheidskritische toepassingen", es: "No para usos críticos de seguridad", en: "Not for safety-critical uses" },
    ],
  },
  {
    slug: "op-maat", icon: "Sparkles", image: "decor.jpg",
    title: { nl: "Gepersonaliseerde prints", es: "Impresión personalizada", en: "Personalised prints" },
    short: { nl: "Naamhangers, cadeaus en unieke objecten met jouw tekst of ontwerp.", es: "Llaveros con nombre, regalos y objetos únicos con tu texto o diseño.", en: "Name tags, gifts and unique objects with your text or design." },
    intro: { nl: "Maak iets dat alleen van jou is: met naam, datum, logo of een eigen idee, in de kleuren die je kiest.", es: "Crea algo único: con nombre, fecha, logo o tu propia idea, en los colores que elijas.", en: "Create something truly yours: with a name, date, logo or your own idea, in the colours you choose." },
    applications: [
      { nl: "Cadeaus en relatiegeschenken", es: "Regalos y obsequios de empresa", en: "Gifts and corporate gifts" },
      { nl: "Naambordjes en sleutelhangers", es: "Placas y llaveros con nombre", en: "Name plates and keychains" },
      { nl: "Litofanieën met je eigen foto", es: "Litofanías con tu foto", en: "Lithophanes with your own photo" },
    ],
    materials: ["PLA", "PETG"],
    advantages: [
      { nl: "Uniek en persoonlijk", es: "Único y personal", en: "Unique and personal" },
      { nl: "Vanaf één stuk", es: "Desde una unidad", en: "From a single piece" },
    ],
    limitations: [
      { nl: "Zeer kleine tekst heeft een minimumgrootte", es: "El texto muy pequeño tiene un tamaño mínimo", en: "Very small text has a minimum size" },
    ],
  },
  {
    slug: "architectuurmodellen", icon: "Building2", image: "architecture.jpg",
    title: { nl: "Architectuurmodellen", es: "Maquetas arquitectónicas", en: "Architectural models" },
    short: { nl: "Schaalmodellen van gebouwen en projecten voor presentaties en wedstrijden.", es: "Maquetas a escala de edificios y proyectos para presentaciones y concursos.", en: "Scale models of buildings and projects for presentations and competitions." },
    intro: { nl: "Op basis van je 3D-model (SketchUp, Revit, Rhino…) maken we een strak schaalmodel, eventueel in meerdere delen.", es: "A partir de tu modelo 3D (SketchUp, Revit, Rhino…) fabricamos una maqueta limpia, también por partes.", en: "From your 3D model (SketchUp, Revit, Rhino…) we produce a clean scale model, optionally in several parts." },
    applications: [
      { nl: "Klantpresentaties", es: "Presentaciones a clientes", en: "Client presentations" },
      { nl: "Studentenprojecten", es: "Proyectos de estudiantes", en: "Student projects" },
      { nl: "Vastgoedverkoop", es: "Venta inmobiliaria", en: "Real-estate sales" },
    ],
    materials: ["PLA", "Hars"],
    advantages: [
      { nl: "Sneller dan handwerk", es: "Más rápido que a mano", en: "Faster than handmade" },
      { nl: "Exact volgens het ontwerp", es: "Exacto según el diseño", en: "Exactly as designed" },
    ],
    limitations: [
      { nl: "Het 3D-model moet printbaar (gesloten) zijn; we helpen bij het nakijken", es: "El modelo debe ser imprimible (cerrado); te ayudamos a revisarlo", en: "The model must be printable (watertight); we help check it" },
    ],
  },
  {
    slug: "3d-ontwerp", icon: "PenTool", image: "design.jpg",
    title: { nl: "3D-ontwerp en modellering", es: "Diseño y modelado 3D", en: "3D design and modelling" },
    short: { nl: "Geen 3D-bestand? Wij ontwerpen het voor je op basis van je idee of schets.", es: "¿Sin archivo 3D? Lo diseñamos a partir de tu idea o boceto.", en: "No 3D file? We design it from your idea or sketch." },
    intro: { nl: "Vertel ons wat je nodig hebt. We maken een printbaar 3D-model en sturen je een voorbeeld ter goedkeuring voor we printen.", es: "Cuéntanos qué necesitas. Creamos un modelo imprimible y te enviamos una vista previa para aprobar antes de imprimir.", en: "Tell us what you need. We create a printable model and send you a preview for approval before printing." },
    applications: [
      { nl: "Van schets naar model", es: "Del boceto al modelo", en: "From sketch to model" },
      { nl: "Bestaande bestanden aanpassen", es: "Adaptar archivos existentes", en: "Adapting existing files" },
      { nl: "Reverse engineering", es: "Ingeniería inversa", en: "Reverse engineering" },
    ],
    materials: [],
    advantages: [
      { nl: "Je ontvangt ook het 3D-bestand", es: "Recibes también el archivo 3D", en: "You also receive the 3D file" },
    ],
    limitations: [
      { nl: "Ontwerptijd wordt apart begroot", es: "El tiempo de diseño se presupuesta aparte", en: "Design time is quoted separately" },
    ],
  },
  {
    slug: "kleine-series", icon: "Boxes", image: "materials.jpg",
    title: { nl: "Kleine series", es: "Series pequeñas", en: "Small batches" },
    short: { nl: "Van 10 tot enkele honderden stuks, zonder dure matrijzen.", es: "De 10 a unos cientos de piezas, sin moldes caros.", en: "From 10 to a few hundred pieces, without expensive moulds." },
    intro: { nl: "Ideaal voor startende merken, evenementen en vervangstukken: we plannen je serie en houden kwaliteit en kleur constant.", es: "Ideal para marcas nuevas, eventos y recambios: planificamos tu serie con calidad y color constantes.", en: "Ideal for new brands, events and spares: we plan your batch with consistent quality and colour." },
    applications: [
      { nl: "Merchandising", es: "Merchandising", en: "Merchandise" },
      { nl: "Productlanceringen", es: "Lanzamientos de producto", en: "Product launches" },
      { nl: "Onderdelen voor kleine productie", es: "Piezas para producción corta", en: "Parts for short runs" },
    ],
    materials: ["PLA", "PETG", "ABS", "ASA"],
    advantages: [
      { nl: "Geen minimum van duizenden stuks", es: "Sin mínimo de miles de unidades", en: "No minimum of thousands" },
      { nl: "Kortingen per aantal (instelbaar)", es: "Descuentos por cantidad (configurables)", en: "Quantity discounts (configurable)" },
    ],
    limitations: [
      { nl: "Voor zeer grote aantallen is spuitgieten goedkoper", es: "Para grandes volúmenes la inyección es más barata", en: "For very large volumes injection moulding is cheaper" },
    ],
  },
];

// ---------------------------------------------------------------- Materiales
export interface MaterialInfo {
  name: string;
  strength: number; flexibility: number; heat: number; detail: number; // 1..5
  finish: T3; uses: T3; limits: T3;
}
export const MATERIALS: MaterialInfo[] = [
  { name: "PLA", strength: 3, flexibility: 1, heat: 1, detail: 4,
    finish: { nl: "Mat tot zijdeglans, veel kleuren", es: "Mate a satinado, muchos colores", en: "Matte to satin, many colours" },
    uses: { nl: "Decoratie, prototypes, cadeaus", es: "Decoración, prototipos, regalos", en: "Decor, prototypes, gifts" },
    limits: { nl: "Vervormt vanaf ±55 °C, niet voor buiten", es: "Se deforma desde ±55 °C, no para exterior", en: "Softens from ±55 °C, not for outdoors" } },
  { name: "PETG", strength: 4, flexibility: 2, heat: 3, detail: 3,
    finish: { nl: "Licht glanzend, ook transparant", es: "Ligeramente brillante, también transparente", en: "Slightly glossy, also transparent" },
    uses: { nl: "Functionele delen, buitengebruik", es: "Piezas funcionales, exterior", en: "Functional parts, outdoor use" },
    limits: { nl: "Minder fijn detail dan PLA", es: "Menos detalle fino que PLA", en: "Less fine detail than PLA" } },
  { name: "ABS", strength: 4, flexibility: 2, heat: 4, detail: 3,
    finish: { nl: "Mat, goed na te bewerken", es: "Mate, fácil de postprocesar", en: "Matte, easy to post-process" },
    uses: { nl: "Behuizingen, auto-onderdelen", es: "Carcasas, piezas de coche", en: "Enclosures, car parts" },
    limits: { nl: "Minder UV-bestendig", es: "Menos resistente a UV", en: "Less UV resistant" } },
  { name: "ASA", strength: 4, flexibility: 2, heat: 4, detail: 3,
    finish: { nl: "Mat, kleurvast", es: "Mate, color estable", en: "Matte, colour-stable" },
    uses: { nl: "Buitenonderdelen, tuin, auto", es: "Exterior, jardín, coche", en: "Outdoor, garden, automotive" },
    limits: { nl: "Beperktere kleurkeuze", es: "Menos colores disponibles", en: "Fewer colours available" } },
  { name: "Nylon", strength: 5, flexibility: 3, heat: 4, detail: 3,
    finish: { nl: "Satijn, slijtvast", es: "Satinado, resistente al desgaste", en: "Satin, wear-resistant" },
    uses: { nl: "Tandwielen, scharnieren, technische delen", es: "Engranajes, bisagras, piezas técnicas", en: "Gears, hinges, technical parts" },
    limits: { nl: "Neemt vocht op, duurder", es: "Absorbe humedad, más caro", en: "Absorbs moisture, more expensive" } },
  { name: "TPU", strength: 3, flexibility: 5, heat: 2, detail: 2,
    finish: { nl: "Rubberachtig, flexibel", es: "Gomoso, flexible", en: "Rubbery, flexible" },
    uses: { nl: "Hoesjes, dempers, afdichtingen", es: "Fundas, amortiguadores, juntas", en: "Cases, dampers, seals" },
    limits: { nl: "Minder fijn detail", es: "Menos detalle", en: "Less detail" } },
  { name: "Hars", strength: 3, flexibility: 1, heat: 2, detail: 5,
    finish: { nl: "Zeer glad, fijn detail", es: "Muy liso, gran detalle", en: "Very smooth, fine detail" },
    uses: { nl: "Miniaturen, juwelen, modellen", es: "Miniaturas, joyería, maquetas", en: "Miniatures, jewellery, models" },
    limits: { nl: "Brosser, niet voor buiten", es: "Más frágil, no para exterior", en: "More brittle, not for outdoors" } },
];

// ---------------------------------------------------------------- Proceso / FAQ / Ventajas
export const PROCESS: { title: T3; text: T3 }[] = [
  { title: { nl: "Upload of beschrijf", es: "Sube o describe", en: "Upload or describe" }, text: { nl: "Upload je STL/OBJ/3MF-bestand of vertel ons je idee.", es: "Sube tu archivo STL/OBJ/3MF o cuéntanos tu idea.", en: "Upload your STL/OBJ/3MF file or tell us your idea." } },
  { title: { nl: "Kies je opties", es: "Elige opciones", en: "Choose options" }, text: { nl: "Materiaal, kleur, aantal en afwerking.", es: "Material, color, cantidad y acabado.", en: "Material, colour, quantity and finish." } },
  { title: { nl: "Ontvang je prijs", es: "Recibe el precio", en: "Get your price" }, text: { nl: "Directe schatting, daarna een definitieve offerte.", es: "Estimación inmediata y después presupuesto definitivo.", en: "Instant estimate, then a final quote." } },
  { title: { nl: "Wij printen en leveren", es: "Imprimimos y enviamos", en: "We print and deliver" }, text: { nl: "Kwaliteitscontrole, verzending of afhalen in Sint-Niklaas.", es: "Control de calidad y envío o recogida en Sint-Niklaas.", en: "Quality check, then shipping or pickup in Sint-Niklaas." } },
];

export const ADVANTAGES: { icon: string; title: T3; text: T3 }[] = [
  { icon: "Gauge", title: { nl: "Directe prijsschatting", es: "Estimación inmediata", en: "Instant estimate" }, text: { nl: "Upload je model en zie meteen gewicht, printtijd en een prijsindicatie.", es: "Sube tu modelo y ve al momento peso, tiempo y precio orientativo.", en: "Upload your model and instantly see weight, print time and a price indication." } },
  { icon: "Ruler", title: { nl: "Precisie", es: "Precisión", en: "Precision" }, text: { nl: "Gekalibreerde printers en controle van elke print.", es: "Impresoras calibradas y control de cada pieza.", en: "Calibrated printers and every print checked." } },
  { icon: "Palette", title: { nl: "Volledig op maat", es: "Totalmente a medida", en: "Fully custom" }, text: { nl: "Jouw ontwerp, jouw kleuren, vanaf één stuk.", es: "Tu diseño, tus colores, desde una unidad.", en: "Your design, your colours, from a single piece." } },
  { icon: "MapPin", title: { nl: "Lokaal in Vlaanderen", es: "Local en Flandes", en: "Local in Flanders" }, text: { nl: "Gemaakt in Sint-Niklaas, persoonlijk contact.", es: "Hecho en Sint-Niklaas, trato personal.", en: "Made in Sint-Niklaas, personal contact." } },
];

export const FAQ: { q: T3; a: T3 }[] = [
  { q: { nl: "Welke bestanden kan ik uploaden?", es: "¿Qué archivos puedo subir?", en: "Which files can I upload?" }, a: { nl: "STL, OBJ en 3MF. Heb je een STEP-bestand of alleen een schets? Stuur het via het contactformulier, dan bekijken we het.", es: "STL, OBJ y 3MF. ¿Tienes un STEP o solo un boceto? Envíalo por el formulario de contacto y lo revisamos.", en: "STL, OBJ and 3MF. Have a STEP file or only a sketch? Send it through the contact form and we'll take a look." } },
  { q: { nl: "Is de online prijs definitief?", es: "¿El precio online es definitivo?", en: "Is the online price final?" }, a: { nl: "Nee. De online prijs is een automatische schatting op basis van je bestand. Je ontvangt altijd een definitieve offerte na controle.", es: "No. El precio online es una estimación automática basada en tu archivo. Siempre recibes un presupuesto definitivo tras revisarlo.", en: "No. The online price is an automatic estimate based on your file. You always receive a final quote after review." } },
  { q: { nl: "Hoe lang duurt een bestelling?", es: "¿Cuánto tarda un pedido?", en: "How long does an order take?" }, a: { nl: "Dat hangt af van grootte, aantal en materiaal. De verwachte termijn staat in je offerte.", es: "Depende del tamaño, la cantidad y el material. El plazo previsto aparece en tu presupuesto.", en: "It depends on size, quantity and material. The expected lead time is shown in your quote." } },
  { q: { nl: "Kan ik mijn bestelling ophalen?", es: "¿Puedo recoger mi pedido?", en: "Can I pick up my order?" }, a: { nl: "Ja, ophalen in Sint-Niklaas kan op afspraak. Verzending is ook mogelijk.", es: "Sí, puedes recogerlo en Sint-Niklaas con cita previa. También enviamos.", en: "Yes, pickup in Sint-Niklaas by appointment. Shipping is also available." } },
  { q: { nl: "Wat gebeurt er met mijn bestanden en foto's?", es: "¿Qué pasa con mis archivos y fotos?", en: "What happens to my files and photos?" }, a: { nl: "Ze worden alleen gebruikt voor jouw bestelling en zijn niet publiek zichtbaar.", es: "Solo se usan para tu pedido y no son visibles públicamente.", en: "They are only used for your order and are never shown publicly." } },
];

// Textos de interfaz de las páginas nuevas
export const UI = {
  heroEyebrow: { nl: "3D-printservice in Sint-Niklaas", es: "Servicio de impresión 3D en Sint-Niklaas", en: "3D printing service in Sint-Niklaas" },
  heroTitle: { nl: "Jouw idee.\nLaag voor laag werkelijkheid.", es: "Tu idea.\nHecha realidad capa a capa.", en: "Your idea.\nMade real, layer by layer." },
  heroText: { nl: "Onderdelen, prototypes, cadeaus en litofanieën op maat. Upload je bestand en ontvang meteen een prijsindicatie.", es: "Piezas, prototipos, regalos y litofanías a medida. Sube tu archivo y recibe al momento un precio orientativo.", en: "Custom parts, prototypes, gifts and lithophanes. Upload your file and get an instant price indication." },
  ctaQuote: { nl: "Offerte aanvragen", es: "Pedir presupuesto", en: "Get a quote" },
  ctaProducts: { nl: "Ontdek producten", es: "Ver productos", en: "Explore products" },
  services: { nl: "Diensten", es: "Servicios", en: "Services" },
  servicesTitle: { nl: "Alles wat je kunt printen.", es: "Todo lo que puedes imprimir.", en: "Everything you can print." },
  servicesText: { nl: "Van één vervangonderdeel tot een kleine serie.", es: "Desde una pieza de recambio hasta una serie pequeña.", en: "From one spare part to a small batch." },
  learnMore: { nl: "Meer info", es: "Más información", en: "Learn more" },
  featured: { nl: "Uitgelichte producten", es: "Productos destacados", en: "Featured products" },
  allProducts: { nl: "Alle producten", es: "Todos los productos", en: "All products" },
  whyTitle: { nl: "Waarom Thuis3D?", es: "¿Por qué Thuis3D?", en: "Why Thuis3D?" },
  processTitle: { nl: "Zo werkt het.", es: "Así funciona.", en: "How it works." },
  lithoEyebrow: { nl: "Litofanieën", es: "Litofanías", en: "Lithophanes" },
  lithoTitle: { nl: "Je foto, tot leven gebracht door licht.", es: "Tu foto, revelada por la luz.", en: "Your photo, brought to life by light." },
  lithoText: { nl: "Upload een foto, kies een vorm en zie meteen hoe je lamp er verlicht uitziet.", es: "Sube una foto, elige la forma y mira al instante cómo queda tu lámpara encendida.", en: "Upload a photo, pick a shape and instantly see your lamp lit up." },
  lithoCta: { nl: "Ontwerp je litofanie", es: "Diseña tu litofanía", en: "Design your lithophane" },
  materialsTitle: { nl: "Het juiste materiaal voor elk project.", es: "El material adecuado para cada proyecto.", en: "The right material for every project." },
  materialsCta: { nl: "Vergelijk materialen", es: "Comparar materiales", en: "Compare materials" },
  faqTitle: { nl: "Veelgestelde vragen", es: "Preguntas frecuentes", en: "Frequently asked questions" },
  contactTitle: { nl: "Klaar om te starten?", es: "¿Empezamos?", en: "Ready to start?" },
  contactText: { nl: "Upload je bestand of stuur ons je idee. We antwoorden snel en persoonlijk.", es: "Sube tu archivo o envíanos tu idea. Respondemos rápido y en persona.", en: "Upload your file or send us your idea. We reply quickly and personally." },
  contactUs: { nl: "Contact", es: "Contacto", en: "Contact" },
  illustrative: { nl: "Illustratieve afbeelding", es: "Imagen ilustrativa", en: "Illustrative image" },
  applications: { nl: "Toepassingen", es: "Aplicaciones", en: "Applications" },
  materials: { nl: "Materialen", es: "Materiales", en: "Materials" },
  advantages: { nl: "Voordelen", es: "Ventajas", en: "Advantages" },
  limitations: { nl: "Goed om te weten", es: "A tener en cuenta", en: "Good to know" },
  howToOrder: { nl: "Zo vraag je het aan", es: "Cómo solicitarlo", en: "How to order" },
  availabilityNote: { nl: "Beschikbaarheid van materialen en kleuren bevestigen we in je offerte.", es: "Confirmamos la disponibilidad de materiales y colores en tu presupuesto.", en: "We confirm material and colour availability in your quote." },
  strength: { nl: "Sterkte", es: "Resistencia", en: "Strength" },
  flexibility: { nl: "Flexibiliteit", es: "Flexibilidad", en: "Flexibility" },
  heat: { nl: "Hittebestendig", es: "Temperatura", en: "Heat resistance" },
  detail: { nl: "Detail", es: "Detalle", en: "Detail" },
  finish: { nl: "Afwerking", es: "Acabado", en: "Finish" },
  uses: { nl: "Toepassingen", es: "Aplicaciones", en: "Uses" },
  limits: { nl: "Beperkingen", es: "Limitaciones", en: "Limitations" },
} satisfies Record<string, T3>;
