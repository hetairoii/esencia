
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { AuthLayout } from "../../components/layout/AuthLayout";
import { Icon } from "../../components/ui";
import { useExperience } from "../../context/ExperienceContext";

export function RegisterPage() {
  const { register, user } = useExperience();
  const navigate = useNavigate();

  // Datos del formulario
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [birthDate, setBirthDate] = useState("");

  // Estado de la interfaz
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  // Si ya existe una sesión, redirigimos a la aplicación.
  if (user) {
    return (
      <Navigate
        to={user.onboardingComplete ? "/descubrir" : "/onboarding"}
        replace
      />
    );
  }

  // El contexto valida correo, contraseña y mayoría de edad.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    try {
      await register(email, password, birthDate);
      navigate("/onboarding");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No pudimos crear tu cuenta. Inténtalo nuevamente."
      );
    }
  };

  return (
    <AuthLayout
      kicker="UNA HISTORIA POR DESCUBRIR"
      title="Mucho gusto."
      subtitle={
        <>
          La mejor forma de comenzar es siendo quien realmente eres
          y mostrando tu{" "}
          <strong className="font-semibold text-[#bf6d55]">
            esencia.
          </strong>
        </>
      }
      illustrationEyebrow="UN COMIENZO DIFERENTE"
      illustrationQuote={
        <>
          “Hay algo especial en conocer a alguien por lo que{" "}
          <em>tiene que contar.</em>”
        </>
      }
      illustrationCaption="TU HISTORIA MERECE SER LEÍDA."
      illustrationBottom="Sin fotos. Con historias. Con intención."
    >
      <form
        className="form-stack flex flex-col gap-[9px]"
        onSubmit={handleSubmit}
        noValidate
      >
        {/* CORREO ELECTRÓNICO */}
        <label className="field-label" htmlFor="register-email">
          Correo electrónico
        </label>

        <div className="input-wrap flex min-h-[56px] items-center gap-3 rounded-xl bg-white px-[14px] text-[#93838c]">
          <Icon name="mail" size={19} />

          <input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="tu@correo.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        {/* CONTRASEÑA */}
        <label className="field-label" htmlFor="register-password">
          Crea una contraseña
        </label>

        <div className="input-wrap flex min-h-[56px] items-center gap-3 rounded-xl bg-white px-[14px] text-[#93838c]">
          <Icon name="lock" size={19} />

          <input
            id="register-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Tu contraseña"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-describedby="password-hint"
            required
          />

          <button
            type="button"
            className="input-icon-button grid place-items-center rounded-md bg-transparent p-1 text-[#8d8089] transition-colors hover:text-[#493b49]"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={
              showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
            }
          >
            <Icon
              name={showPassword ? "eye-off" : "eye"}
              size={19}
            />
          </button>
        </div>

        <p
          id="password-hint"
          className="mb-3 text-[11px] leading-relaxed text-[#8f838c]"
        >
          Usa entre 8 y 72 caracteres, incluyendo una letra y un número.
        </p>

        {/* FECHA DE NACIMIENTO */}
        <label className="field-label" htmlFor="register-date">
          Fecha de nacimiento
        </label>

        <div className="input-wrap flex min-h-[56px] items-center gap-3 rounded-xl bg-white px-[14px] text-[#93838c]">
          <Icon name="calendar" size={19} />

          <input
            id="register-date"
            type="date"
            autoComplete="bday"
            max={new Date().toISOString().slice(0, 10)}
            value={birthDate}
            onChange={(event) => setBirthDate(event.target.value)}
            aria-describedby="birthdate-hint"
            required
          />
        </div>

        <p
          id="birthdate-hint"
          className="mb-3 text-[11px] leading-relaxed text-[#8f838c]"
        >
          Esencia es un espacio para personas mayores de 18 años.
        </p>

        {/* MENSAJE DE ERROR */}
        {error && (
          <p
            className="my-2 flex items-start gap-2 rounded-xl border border-[#f3c8c4] bg-[#fff0ef] p-3 text-[12px] text-[#aa3d43]"
            role="alert"
          >
            <Icon name="alert" size={16} />
            {error}
          </p>
        )}

        {/* CREAR CUENTA */}
        <button
          type="submit"
          className="button button-accent button-large button-block mt-3 inline-flex w-full items-center justify-center gap-3 rounded-[14px] bg-[#ec764e] px-[22px] py-[17px] text-[14px] font-bold !text-[#211a20] shadow-[0_9px_23px_#ed775020] transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-[#f28a66] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#bd674d]"
        >
          Crear mi espacio
          <Icon name="arrow-right" size={20} />
        </button>
      </form>

      {/* ENLACE A INICIO DE SESIÓN */}
      <p className="auth-alt !mt-9 text-center text-[13px] text-[#73676f]">
        ¿Ya tienes una cuenta?{" "}
        <Link to="/ingresar">
          Inicia sesión
          <Icon name="arrow-up-right" size={15} />
        </Link>
      </p>
    </AuthLayout>
  );
}
