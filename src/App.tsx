import { lazyRetry } from "@/lib/lazyRetry";
import { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { ResponsiveProvider } from "@/contexts/ResponsiveContext";
import { useVisitorTracking } from "@/hooks/useVisitorTracking";
import { useGlobalColors } from "@/hooks/useGlobalColors";
import { Layout } from "./components/Layout";
import { AdminLayout } from "./components/AdminLayout";
import { ErrorBoundary } from "./components/ErrorBoundary";

// Public pages - optimized lazy loading
import Home from "./pages/Home";
import Auth from "./pages/Auth";
const Products = lazyRetry(() => import("./pages/Products"));
const ServicesIndex = lazyRetry(() => import("./pages/Services").then((m) => ({ default: m.ServicesIndex })));
const ServiceDetail = lazyRetry(() => import("./pages/Services").then((m) => ({ default: m.ServiceDetail })));
const MaterialsGuide = lazyRetry(() => import("./pages/Materials"));
const Contact = lazyRetry(() => import("./pages/Contact"));
const ProductDetail = lazyRetry(() => import("./pages/ProductDetail"));
const Cart = lazyRetry(() => import("./pages/Cart"));
const PublicQuotes = lazyRetry(() => import("./pages/Quotes"));
const Blog = lazyRetry(() => import("./pages/Blog"));
const BlogPost = lazyRetry(() => import("./pages/BlogPost"));
const GiftCard = lazyRetry(() => import("./pages/GiftCard"));
const PaymentInstructions = lazyRetry(() => import("./pages/PaymentInstructions"));
const CardPaymentPage = lazyRetry(() => import("./pages/CardPaymentPage"));
const RevolutPaymentPage = lazyRetry(() => import("./pages/RevolutPaymentPage"));
const PaymentProcessing = lazyRetry(() => import("./pages/PaymentProcessing"));
const Page = lazyRetry(() => import("./pages/Page"));
const StaticPage = lazyRetry(() => import("./pages/StaticPage"));
const ShippingInfo = lazyRetry(() => import("./pages/ShippingInfo"));
const PaymentSummary = lazyRetry(() => import("./pages/PaymentSummary"));
const Payment = lazyRetry(() => import("./pages/Payment"));
const LegalPage = lazyRetry(() => import("./pages/LegalPage"));
const Lithophany = lazyRetry(() => import("./pages/Lithophany"));

// Components loaded immediately
import CookieConsent from "./components/CookieConsent";
import ScrollToTop from "./components/ScrollToTop";
import NotFound from "./pages/NotFound";
import { SEOHead } from "./components/SEOHead";
import SiteMascot from "./components/SiteMascot";

// User pages - lazy loaded
const MyAccount = lazyRetry(() => import("./pages/user/MyAccount"));
const OrderDetail = lazyRetry(() => import("./pages/user/OrderDetail"));
const UserInvoiceView = lazyRetry(() => import("./pages/user/InvoiceView"));
const GiftCardView = lazyRetry(() => import("./pages/user/GiftCardView"));
const UserQuoteDetail = lazyRetry(() => import("./pages/user/QuoteDetail"));
const UserMessages = lazyRetry(() => import("./pages/user/Messages"));

// Admin pages - lazy loaded for better code splitting
const VisitorAnalytics = lazyRetry(() => import("./pages/admin/VisitorAnalytics"));
const Admin = lazyRetry(() => import("./pages/Admin"));
const AdminDashboard = lazyRetry(() => import("./pages/AdminDashboard"));
const Loyalty = lazyRetry(() => import("./pages/admin/Loyalty"));
const Coupons = lazyRetry(() => import("./pages/admin/Coupons"));
const GiftCardsEnhanced = lazyRetry(() => import("./pages/admin/GiftCardsEnhanced"));
const Reviews = lazyRetry(() => import("./pages/admin/Reviews"));
const BlogAdmin = lazyRetry(() => import("./pages/admin/BlogAdmin"));
const Pages = lazyRetry(() => import("./pages/admin/Pages"));
const OrdersEnhanced = lazyRetry(() => import("./pages/admin/OrdersEnhanced"));
const AdminQuotes = lazyRetry(() => import("./pages/admin/Quotes"));
const QuoteDetail = lazyRetry(() => import("./pages/admin/QuoteDetail"));
const CreateQuote = lazyRetry(() => import("./pages/admin/CreateQuote"));
const AdminOrderDetail = lazyRetry(() => import("./pages/admin/OrderDetail"));
const CreateOrder = lazyRetry(() => import("./pages/admin/CreateOrder"));
const Users = lazyRetry(() => import("./pages/admin/Users"));
const Materials = lazyRetry(() => import("./pages/admin/Materials"));
const Colors = lazyRetry(() => import("./pages/admin/Colors"));
const PinManagement = lazyRetry(() => import("./pages/admin/PinManagement"));
const ProductsAdminEnhanced = lazyRetry(() => import("./pages/admin/ProductsAdminEnhanced"));
const Categories = lazyRetry(() => import("./pages/admin/Categories"));
const Messages = lazyRetry(() => import("./pages/admin/Messages"));
const Trash = lazyRetry(() => import("./pages/admin/Trash"));
const BackupConfig = lazyRetry(() => import("./pages/admin/BackupConfig"));
const Statuses = lazyRetry(() => import("./pages/admin/Statuses"));
const RolesPermissions = lazyRetry(() => import("./pages/admin/RolesPermissions"));
const Invoices = lazyRetry(() => import("./pages/admin/Invoices"));
const InvoiceView = lazyRetry(() => import("./pages/admin/InvoiceView"));
const PaymentConfig = lazyRetry(() => import("./pages/admin/PaymentConfig"));
const TaxConfiguration = lazyRetry(() => import("./pages/admin/TaxConfiguration"));
const ShippingManagement = lazyRetry(() => import("./pages/admin/ShippingManagement"));
const ContentManagement = lazyRetry(() => import("./pages/admin/ContentManagement"));
const SiteCustomizer = lazyRetry(() => import("./pages/admin/SiteCustomizer"));
const LegalPages = lazyRetry(() => import("./pages/admin/LegalPages"));
const CalibrationSettings = lazyRetry(() => import("./pages/admin/CalibrationSettings"));
const CalibrationProfiles = lazyRetry(() => import("./pages/admin/CalibrationProfiles"));
const PrintingCalculatorSettings = lazyRetry(() => import("./pages/admin/PrintingCalculatorSettings"));
const CalculatorAccuracy = lazyRetry(() => import("./pages/admin/CalculatorAccuracy"));
const SupportDetectionSettings = lazyRetry(() => import("./pages/admin/SupportDetectionSettings"));
const PreviewModels = lazyRetry(() => import("./pages/admin/PreviewModels"));
const QuantityDiscounts = lazyRetry(() => import("./pages/admin/QuantityDiscounts"));
const SEOManager = lazyRetry(() => import("./pages/admin/SEOManager"));
const GalleryAdmin = lazyRetry(() => import("./pages/admin/GalleryAdmin"));
const TranslationManagement = lazyRetry(() => import("./pages/admin/TranslationManagement"));
const PageBuilder = lazyRetry(() => import("./pages/admin/PageBuilder"));
const EmailManagement = lazyRetry(() => import("./pages/admin/EmailManagement"));
const DatabaseAdmin = lazyRetry(() => import("./pages/admin/DatabaseAdmin"));
const Inventory = lazyRetry(() => import("./pages/admin/Inventory"));
const MascotSettings = lazyRetry(() => import("./pages/admin/MascotSettings"));
const LithophanyAdmin = lazyRetry(() => import("./pages/admin/LithophanyAdmin"));

// Public pages that need to stay eager
import Gallery from "./pages/Gallery";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// Loading fallback component
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
  </div>
);

const App = () => {
  // Load and apply global colors on app start
  useGlobalColors();
  // Track visitor activity
  useVisitorTracking();

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="light" forcedTheme="light">
        <ResponsiveProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "") || undefined}>
              <ErrorBoundary>
                <SEOHead />
                <ScrollToTop />
              <Suspense fallback={<PageLoader />}>
                <Routes>
            {/* Public routes with Layout */}
            <Route path="/" element={<Layout><Home /></Layout>} />
            <Route path="/auth" element={<Layout><Auth /></Layout>} />
            <Route path="/productos" element={<Layout><Products /></Layout>} />
            <Route path="/producto/:id" element={<Layout><ProductDetail /></Layout>} />
            <Route path="/carrito" element={<Layout><Cart /></Layout>} />
            <Route path="/cotizaciones" element={<Layout><PublicQuotes /></Layout>} />
            <Route path="/blog" element={<Layout><Blog /></Layout>} />
            <Route path="/blog/:slug" element={<Layout><BlogPost /></Layout>} />
            <Route path="/tarjetas-regalo" element={<Layout><GiftCard /></Layout>} />
            <Route path="/galeria" element={<Layout><Gallery /></Layout>} />
            <Route path="/pago-instrucciones" element={<Layout><PaymentInstructions /></Layout>} />
            <Route path="/pago-tarjeta" element={<Layout><CardPaymentPage /></Layout>} />
            <Route path="/pago-revolut" element={<Layout><RevolutPaymentPage /></Layout>} />
            <Route path="/pago-en-proceso" element={<Layout><PaymentProcessing /></Layout>} />
            <Route path="/informacion-envio" element={<Layout><ShippingInfo /></Layout>} />
            <Route path="/resumen-pago" element={<Layout><PaymentSummary /></Layout>} />
            <Route path="/pago" element={<Layout><Payment /></Layout>} />
            <Route path="/page/:slug" element={<Layout><StaticPage /></Layout>} />
            <Route path="/litofanias" element={<Layout><Lithophany /></Layout>} />
            <Route path="/diensten" element={<Layout><ServicesIndex /></Layout>} />
            <Route path="/diensten/:slug" element={<Layout><ServiceDetail /></Layout>} />
            <Route path="/materialen" element={<Layout><MaterialsGuide /></Layout>} />
            <Route path="/contact" element={<Layout><Contact /></Layout>} />
            <Route path="/legal/:type" element={<Layout><LegalPage /></Layout>} />
            <Route path="/mi-cuenta" element={<Layout><MyAccount /></Layout>} />
            <Route path="/pedido/:id" element={<Layout><OrderDetail /></Layout>} />
            <Route path="/factura/:id" element={<UserInvoiceView />} />
            <Route path="/mis-tarjetas-regalo" element={<Layout><GiftCardView /></Layout>} />
            <Route path="/cotizacion/:id" element={<Layout><UserQuoteDetail /></Layout>} />
            <Route path="/mis-mensajes" element={<Layout><UserMessages /></Layout>} />
            
            {/* Admin routes */}
            <Route path="/admin" element={<AdminLayout><AdminDashboard /></AdminLayout>} />
            <Route path="/admin/dashboard" element={<AdminLayout><AdminDashboard /></AdminLayout>} />
            <Route path="/admin/loyalty" element={<AdminLayout><Loyalty /></AdminLayout>} />
            <Route path="/admin/coupons" element={<AdminLayout><Coupons /></AdminLayout>} />
            <Route path="/admin/gift-cards" element={<AdminLayout><GiftCardsEnhanced /></AdminLayout>} />
            <Route path="/admin/reviews" element={<AdminLayout><Reviews /></AdminLayout>} />
            <Route path="/admin/blog" element={<AdminLayout><BlogAdmin /></AdminLayout>} />
            <Route path="/admin/pages" element={<AdminLayout><Pages /></AdminLayout>} />
            <Route path="/admin/pedidos" element={<AdminLayout><OrdersEnhanced /></AdminLayout>} />
            <Route path="/admin/pedidos/:id" element={<AdminLayout><AdminOrderDetail /></AdminLayout>} />
            <Route path="/admin/pedidos/crear" element={<AdminLayout><CreateOrder /></AdminLayout>} />
            <Route path="/admin/cotizaciones" element={<AdminLayout><AdminQuotes /></AdminLayout>} />
            <Route path="/admin/cotizaciones/crear" element={<AdminLayout><CreateQuote /></AdminLayout>} />
            <Route path="/admin/cotizaciones/:id" element={<AdminLayout><QuoteDetail /></AdminLayout>} />
            <Route path="/admin/litofanias" element={<AdminLayout><LithophanyAdmin /></AdminLayout>} />
            <Route path="/admin/usuarios" element={<AdminLayout><Users /></AdminLayout>} />
            <Route path="/admin/materiales" element={<AdminLayout><Materials /></AdminLayout>} />
            <Route path="/admin/colores" element={<AdminLayout><Colors /></AdminLayout>} />
            <Route path="/admin/categorias" element={<AdminLayout><Categories /></AdminLayout>} />
            <Route path="/admin/productos" element={<AdminLayout><ProductsAdminEnhanced /></AdminLayout>} />
            <Route path="/admin/messages" element={<AdminLayout><Messages /></AdminLayout>} />
            <Route path="/admin/trash" element={<AdminLayout><Trash /></AdminLayout>} />
            <Route path="/admin/backup-config" element={<AdminLayout><BackupConfig /></AdminLayout>} />
            <Route path="/admin/estados" element={<AdminLayout><Statuses /></AdminLayout>} />
            <Route path="/admin/roles" element={<AdminLayout><RolesPermissions /></AdminLayout>} />
            <Route path="/admin/facturas" element={<AdminLayout><Invoices /></AdminLayout>} />
            <Route path="/admin/facturas/:id" element={<AdminLayout><InvoiceView /></AdminLayout>} />
            <Route path="/admin/configuracion-pagos" element={<AdminLayout><PaymentConfig /></AdminLayout>} />
            <Route path="/admin/configuracion-iva" element={<AdminLayout><TaxConfiguration /></AdminLayout>} />
            <Route path="/admin/gestion-envios" element={<AdminLayout><ShippingManagement /></AdminLayout>} />
            <Route path="/admin/contenido" element={<AdminLayout><ContentManagement /></AdminLayout>} />
            <Route path="/admin/personalizador" element={<AdminLayout><SiteCustomizer /></AdminLayout>} />
            <Route path="/admin/paginas-legales" element={<AdminLayout><LegalPages /></AdminLayout>} />
            <Route path="/admin/pin" element={<AdminLayout><PinManagement /></AdminLayout>} />
            <Route path="/admin/calculadora-3d" element={<AdminLayout><PrintingCalculatorSettings /></AdminLayout>} />
            <Route path="/admin/descuentos-cantidad" element={<AdminLayout><QuantityDiscounts /></AdminLayout>} />
            <Route path="/admin/calibracion" element={<AdminLayout><CalibrationSettings /></AdminLayout>} />
            <Route path="/admin/perfiles-calibracion" element={<AdminLayout><CalibrationProfiles /></AdminLayout>} />
            <Route path="/admin/precision-calculadora" element={<AdminLayout><CalculatorAccuracy /></AdminLayout>} />
            <Route path="/admin/deteccion-soportes" element={<AdminLayout><SupportDetectionSettings /></AdminLayout>} />
            <Route path="/admin/modelos-vista-previa" element={<AdminLayout><PreviewModels /></AdminLayout>} />
            <Route path="/admin/galeria" element={<AdminLayout><GalleryAdmin /></AdminLayout>} />
            <Route path="/admin/visitantes" element={<AdminLayout><VisitorAnalytics /></AdminLayout>} />
            <Route path="/admin/seo" element={<AdminLayout><SEOManager /></AdminLayout>} />
            <Route path="/admin/traducciones" element={<AdminLayout><TranslationManagement /></AdminLayout>} />
            <Route path="/admin/page-builder" element={<AdminLayout><PageBuilder /></AdminLayout>} />
            <Route path="/admin/emails" element={<AdminLayout><EmailManagement /></AdminLayout>} />
            <Route path="/admin/database" element={<AdminLayout><DatabaseAdmin /></AdminLayout>} />
            <Route path="/admin/inventario" element={<AdminLayout><Inventory /></AdminLayout>} />
            <Route path="/admin/mascota" element={<AdminLayout><MascotSettings /></AdminLayout>} />
            
            
            {/* 404 route */}
            <Route path="*" element={<Layout><NotFound /></Layout>} />
          </Routes>
            </Suspense>
            <SiteMascot />
            <CookieConsent />
              </ErrorBoundary>
          </BrowserRouter>
        </TooltipProvider>
        </ResponsiveProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
