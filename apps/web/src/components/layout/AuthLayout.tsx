
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { Brand, Icon } from "../ui";

interface AuthLayoutProps {
  children: ReactNode;

  // Contenido principal del formulario
  kicker: string;
  title: string;
  subtitle: ReactNode;

  // Contenido opcional de la columna izquierda
  illustrationEyebrow?: string;
  illustrationQuote?: ReactNode;
  illustrationCaption?: string;
  illustrationBottom?: string;
}

export function AuthLayout({
  children,
  kicker,
  title,
  subtitle,

  illustrationEyebrow = "NO ES SOLO UN MATCH",
  illustrationQuote = (
    <>
      "Que alguien quiera conocer <em>tu mundo,</em> no solo verlo."
    </>
  ),
  illustrationCaption = "TU HISTORIA EMPIEZA CON PALABRAS.",
  illustrationBottom = "Sin fotos. Sin apariencias. Con intención.",
}: AuthLayoutProps) {
  return (
    <div className="auth-page grid min-h-screen grid-cols-[minmax(400px,.93fr)_1fr]">

      {/* COLUMNA IZQUIERDA: MENSAJE DE ESENCIA */}
      <section className="auth-illustration relative flex flex-col overflow-hidden bg-[#211a27] px-[55px] pb-[35px] pt-[46px] text-[#fff7ee]">

        <div className="auth-logo relative z-[2]">
          <Brand light />
        </div>

        {/* Efectos decorativos */}
        <div
          className="auth-ambient auth-ambient-a pointer-events-none absolute left-[-100px] top-[15%] h-[600px] w-[600px] rounded-full"
          aria-hidden="true"
        />

        <div
          className="auth-ambient auth-ambient-b pointer-events-none absolute bottom-[-100px] right-[-280px] h-[520px] w-[520px] rounded-full"
          aria-hidden="true"
        />

        {/* Texto editorial */}
        <div className="auth-illustration-inner relative z-[2] my-auto">
          <div className="eyebrow light-eyebrow inline-flex items-center gap-[10px] text-[10.5px] font-bold uppercase tracking-[.17em] text-[#fac0a9]">
            <span className="eyebrow-line inline-block h-px w-[25px] bg-current" />

            {illustrationEyebrow}
          </div>

          <div className="auth-quotes relative mt-[50px] max-w-[525px]">
            <span
              className="auth-quote-symbol"
              aria-hidden="true"
            >
              “
            </span>

            <p>{illustrationQuote}</p>

            <span className="auth-quote-footer text-[10px] font-extrabold tracking-[.16em] text-[#d9adad]">
              {illustrationCaption}
            </span>
          </div>
        </div>

        <div className="auth-bottom relative z-[2] flex items-center justify-between text-[12px] text-[#b9abb6]">
          <span>{illustrationBottom}</span>

          <span
            className="auth-bottom-mark"
            aria-hidden="true"
          >
            <Icon name="message" size={29} />
          </span>
        </div>
      </section>

      {/* COLUMNA DERECHA: FORMULARIO */}
      <section className="auth-form-side flex flex-col bg-[#fcf9f5] px-[10%] py-[30px]">

        <div className="auth-mobile-logo hidden">
          <Brand />
        </div>

        <div className="auth-card m-auto py-[55px]">

          <div className="eyebrow inline-flex items-center gap-[10px] text-[10.5px] font-bold uppercase tracking-[.17em] text-[#a35b48]">
            <span className="eyebrow-line inline-block h-px w-[25px] bg-current" />

            {kicker}
          </div>

          <h1>{title}</h1>

          <p className="auth-subtitle mb-[37px] text-[14px] leading-[1.7] text-[#766f77]">
            {subtitle}
          </p>

          {children}

          <div className="auth-privacy">
            <Icon name="shield" size={17} />

            <span>
              Tu perfil se construye con palabras, respuestas e intereses.
            </span>
          </div>
        </div>

        {/* Navegación inferior */}
        <div className="auth-form-footer flex w-full items-center justify-between gap-3 text-[12px] text-[#8c8389]">
          <Link to="/">
            <Icon name="arrow-left" size={16} />
            Volver a Esencia
          </Link>
        </div>
      </section>
    </div>
  );
}
