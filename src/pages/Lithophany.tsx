import { useTranslation } from "react-i18next";
import { SEOHead } from "@/components/SEOHead";
import { LithophaneStudio } from "@/components/lithophane/LithophaneStudio";

const Lithophany = () => {
  const { i18n } = useTranslation();
  const es = !i18n.language?.startsWith("en") && !i18n.language?.startsWith("nl");
  return (
    <>
      <SEOHead
        title={es ? "Crea tu litofanía 3D personalizada" : "Create your custom 3D lithophane"}
        description={es
          ? "Convierte tus fotos en litofanías y lámparas 3D: planas, curvas, cilíndricas, corazón, luna, con texto, marco y a todo color. Vista previa iluminada y precio al instante."
          : "Turn your photos into 3D lithophanes and lamps: flat, curved, cylinder, heart, moon, with text, frame and full color. Lit preview and instant price."}
      />
      <div className="container mx-auto max-w-7xl px-4 py-6 md:py-8">
        <div className="mb-6 text-center">
          <h1 className="mb-2 text-3xl font-bold md:text-4xl">{es ? "Crea tu litofanía 3D" : "Create your 3D lithophane"}</h1>
          <p className="mx-auto max-w-2xl text-muted-foreground">
            {es
              ? "Sube una foto, elige la forma, añade texto o marco y mira cómo queda encendida antes de pedirla."
              : "Upload a photo, pick a shape, add text or a frame and see it lit before you order."}
          </p>
        </div>
        <LithophaneStudio />
      </div>
    </>
  );
};

export default Lithophany;
