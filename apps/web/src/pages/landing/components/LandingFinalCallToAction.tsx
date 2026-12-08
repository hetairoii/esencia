
import { Link } from 'react-router-dom';
import { Icon } from '../../../components/ui';
import type { LandingInterest } from '../types';
import { landingStories } from '../landingStories';


interface LandingFinalCallToActionProps {
  activeInterest: LandingInterest | null;
  user: boolean;
}

export function LandingFinalCallToAction({
  activeInterest,
  user,
}: LandingFinalCallToActionProps) {
  const story = landingStories[activeInterest ?? 'conversaciones'];

  return (
    <section
      id="cierre"
      className="
        site-container mx-auto mb-[90px]
        grid grid-cols-1 items-center gap-7
        overflow-hidden rounded-[30px]
        bg-esencia-peach text-[#211a20]
        px-7 py-12
        sm:px-10 sm:py-14
        lg:min-h-[430px]
        lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]
        lg:gap-12 lg:px-14
      "
    >
      {/* COLUMNA IZQUIERDA: MENSAJES */}
      <div
        className="
          relative order-2
          mx-auto h-[310px] w-full max-w-[410px]
          lg:order-1 lg:h-[320px]
        "
      >
        {/* Pregunta */}
        <div
          className="
            absolute left-[2%] top-2
            w-[86%] max-w-[350px]
            -rotate-3 rounded-[24px]
            border border-[#8e6671]/30
            bg-[#fff8f0] p-6 text-[#442f38]
            shadow-[0_16px_38px_#5c34432a]
            transition-[transform,box-shadow]
            duration-300 ease-out
            motion-safe:hover:-translate-y-1
            motion-safe:hover:-rotate-1
            hover:shadow-[0_21px_40px_#5c34433a]
            sm:p-7
          "
        >
          <span
            className="
              mb-3 block text-[10px] font-extrabold
              tracking-[0.15em] text-[#a16456]
            "
          >
            UNA PREGUNTA PARA CONECTAR
          </span>

          <p
            className="
              m-0 font-esencia-serif
              text-[clamp(23px,2.4vw,31px)]
              italic leading-[1.16] tracking-[-0.03em]
            "
          >
            {story.question}
          </p>

          <span
            className="
              mt-4 block border-t border-[#d6b9ad]
              pt-3 text-[12px] text-[#795c62]
            "
          >
            A veces, una pregunta basta.
          </span>
        </div>

        {/* Respuesta */}
        <div
          className="
            absolute bottom-2 right-[1%]
            w-[67%] max-w-[265px]
            rotate-[4deg] rounded-[19px]
            border border-[#a47983]/35
            bg-[#f9ddd5] p-4 text-[#4b2a36]
            shadow-[0_12px_26px_#5c34432a]
            transition-[transform,box-shadow]
            duration-300 ease-out
            motion-safe:hover:-translate-y-1
            motion-safe:hover:rotate-2
            hover:shadow-[0_19px_34px_#5c344339]
            sm:p-5
          "
        >
          <span
            className="
              mb-2 block text-[10px] font-bold
              tracking-[0.12em] text-[#965e68]
            "
          >
            UNA RESPUESTA
          </span>

          <p className="m-0 text-[13px] leading-[1.6] sm:text-[14px]">
            {story.answer}
          </p>

          <span
            className="mt-2 block text-right text-[#bc6d70]"
            aria-hidden="true"
          >
            ♥
          </span>
        </div>
      </div>

      {/* COLUMNA DERECHA: MENSAJE PRINCIPAL */}
      <div
        className="
          order-1 max-w-[570px]
          justify-self-center
          lg:order-2 lg:justify-self-start
        "
      >
        <span
          className="
            block text-[10px] font-extrabold uppercase
            tracking-[0.16em] text-[#885447]
            sm:text-[11px]
          "
        >
          LO MÁS INTERESANTE DE TI NO SE VE.
        </span>

        <h2
          className="
            my-5 text-[clamp(38px,4.3vw,59px)]
            font-bold leading-[1.1] tracking-[-0.055em]
          "
        >
          Tal vez tu próxima gran historia empiece{' '}
          <em className="font-esencia-serif font-normal text-[#603742]">
            aquí.
          </em>
        </h2>

        <p className="mb-7 text-[14px] leading-[1.7]">
          Un espacio para descubrir antes de juzgar.
        </p>

        <Link
          to={user ? "/descubrir" : "/registro"}
          className="
            inline-flex items-center justify-center gap-3
            rounded-[14px] bg-[#211a20]
            px-[22px] py-[17px]
            text-[14px] font-bold !text-[#fffaf5]
            shadow-[0_8px_24px_#41212a22]
            transition-[transform,background-color]
            duration-200
            hover:-translate-y-0.5 hover:bg-[#38252f]
            focus-visible:outline-2
            focus-visible:outline-offset-4
            focus-visible:outline-[#211a20]
          "
        >
          {user ? "Continuar mi historia" : "Empieza tu historia"}
          <Icon name="arrow-up-right" size={20} />
        </Link>
      </div>
    </section>
  );
}
