import Link from "next/link";
import {
  ArrowRight,
  BadgePercent,
  ReceiptText,
  UserCheck,
  Wallet,
} from "lucide-react";
import { MODO_MANTENIMIENTO } from "@/config/mantenimiento";
import { PantallaMantenimiento } from "@/components/pantalla-mantenimiento";
import { LandingHeader } from "@/components/landing/landing-header";
import { HeroSection } from "@/components/landing/hero-section";
import { LoanSimulator } from "@/components/landing/loan-simulator";
import { FaqAccordion } from "@/components/landing/faq-and-legal";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingLegalProvider } from "@/components/landing/landing-legal-provider";
import { faqs, GITHUB_WEB_URL, metrics } from "@/components/landing/landing-data";

const features = [
  {
    title: "Cuentas y Billeteras",
    description:
      "Controla saldos de efectivo, bancos y billeteras con transferencias y trazabilidad.",
    tag: "Liquidez",
    icon: Wallet,
  },
  {
    title: "Préstamos y Ventas a Crédito",
    description:
      "Registra dinero prestado o ventas en cuotas sin descontar de tus cuentas, con o sin interés.",
    tag: "Flexible",
    icon: BadgePercent,
  },
  {
    title: "Recibos Digitales",
    description:
      "Emite comprobantes con folio y desglose claro, listos para compartir o imprimir en PDF.",
    tag: "PDF & Folio",
    icon: ReceiptText,
  },
  {
    title: "Kardex de Clientes",
    description:
      "Monitorea el historial de cobros, saldos pendientes y el semáforo de puntualidad.",
    tag: "Historial",
    icon: UserCheck,
  },
];

export default function Home() {
  if (MODO_MANTENIMIENTO) {
    return <PantallaMantenimiento />;
  }

  return (
    <LandingLegalProvider>
      <div className="min-h-screen bg-surface text-on-surface antialiased flex flex-col selection:bg-primary-container selection:text-on-primary-container">
        <LandingHeader />

        <main className="w-full pt-16 bg-surface overflow-x-hidden">
          <HeroSection />

          {/* ─── CINTILLO DE MÉTRICAS RÁPIDAS ─── */}
          <section className="w-full py-6 bg-surface-container-lowest border-b border-surface-container-high/40">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                {metrics.map((metric) => (
                  <div
                    key={metric.label}
                    className="p-2 rounded-xl transition-colors hover:bg-surface-container-low/40"
                  >
                    <p
                      className={`font-heading text-xl sm:text-2xl font-extrabold ${
                        metric.highlight ? "text-primary" : "text-on-surface"
                      }`}
                    >
                      {metric.value}
                    </p>
                    <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                      {metric.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <LoanSimulator />

          {/* ─── SECCIÓN: CARACTERÍSTICAS ─── */}
          <section className="w-full py-16 sm:py-20 border-t border-surface-container-high/40 scroll-mt-20" id="alcance">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-12">
              <div className="text-center max-w-xl mx-auto mb-10 sm:mb-12">
                <span className="font-mono text-primary font-semibold text-xs uppercase tracking-wider">
                  Funciones clave
                </span>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-on-surface mt-1.5 tracking-tight">
                  Todo lo que necesitas, sin ruido
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                {features.map((feature) => {
                  const IconComponent = feature.icon;
                  return (
                    <div
                      key={feature.title}
                      className="bg-surface-container-lowest p-5 rounded-2xl border border-outline/15 hover:border-primary/30 transition-colors flex flex-col justify-between"
                    >
                      <div>
                        <div className="mb-4 flex items-center justify-between">
                          <div className="w-10 h-10 rounded-xl bg-primary/8 text-primary flex items-center justify-center">
                            <IconComponent className="w-5 h-5" />
                          </div>
                          <span className="text-[11px] font-mono font-medium text-on-surface-variant">
                            {feature.tag}
                          </span>
                        </div>

                        <h3 className="font-heading text-base font-bold text-on-surface mb-1.5 tracking-tight">
                          {feature.title}
                        </h3>
                        <p className="text-xs text-on-surface-variant leading-relaxed">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ─── SECCIÓN: PREGUNTAS FRECUENTES ─── */}
          <section
            className="w-full py-14 sm:py-16 bg-surface-container-low/60 border-t border-surface-container-high/40 scroll-mt-20"
            id="faq"
          >
            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-8">
                <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
                  Preguntas frecuentes
                </h2>
                <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
                  Respuestas directas sobre el uso de FinPal.
                </p>
              </div>

              <FaqAccordion />

              {/* Schema.org FAQPage para SEO (renderizado en servidor) */}
              <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                  __html: JSON.stringify({
                    "@context": "https://schema.org",
                    "@type": "FAQPage",
                    mainEntity: faqs.map((faq) => ({
                      "@type": "Question",
                      name: faq.pregunta,
                      acceptedAnswer: {
                        "@type": "Answer",
                        text: faq.respuesta,
                      },
                    })),
                  }),
                }}
              />
            </div>
          </section>

          {/* ─── BANNER FINAL ─── */}
          <section className="w-full py-16 bg-surface-container relative overflow-hidden">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[250px] bg-primary/10 blur-[90px] rounded-full pointer-events-none" />

            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
              <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-on-surface tracking-tight">
                Organiza tus finanzas hoy
              </h2>
              <p className="text-sm sm:text-base text-on-surface-variant mt-2 max-w-lg mx-auto">
                Empieza gratis en 30 segundos. Sin tarjetas ni compromisos.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
                <Link
                  className="px-6 py-3 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-semibold text-sm transition-all shadow-sm flex items-center gap-2"
                  href="/registrarse"
                >
                  <span>Crear cuenta gratis</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  className="px-5 py-3 rounded-xl bg-surface-container-lowest text-on-surface hover:bg-surface-container font-semibold text-sm transition-colors border border-surface-container-high/70"
                  href="/iniciar-sesion"
                >
                  <span>Iniciar sesión</span>
                </Link>
              </div>
              <p className="text-[11px] text-on-surface-variant mt-5">
                Software libre y transparente •{" "}
                <a
                  href={GITHUB_WEB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline font-semibold"
                >
                  Código en GitHub
                </a>
              </p>
            </div>
          </section>

          <LandingFooter />
        </main>
      </div>
    </LandingLegalProvider>
  );
}
