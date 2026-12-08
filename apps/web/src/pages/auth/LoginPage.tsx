
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { AuthLayout } from "../../components/layout/AuthLayout";
import { Icon } from "../../components/ui";
import { useExperience } from "../../context/ExperienceContext";


export function LoginPage() {
  const { login, user, initializing } = useExperience();
  const navigate = useNavigate();

  // Datos de acceso
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Estado del formulario
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  // Iniciar sesión con el backend
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    try {
      const onboardingComplete = await login(email, password);

      navigate(
        onboardingComplete ? "/descubrir" : "/onboarding",
        { replace: true }
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No pudimos iniciar sesión. Comprueba tus datos e inténtalo nuevamente."
      );
    }
  };

  // Esperar mientras se recupera la sesión del servidor
  if (initializing) {
    return (
      <div
        role="status"
        className="min-h-screen grid place-items-center"
      >
        Verificando tu sesión...
      </div>
    );
  }

  // Si ya inició sesión, redirigir a la aplicación
  if (user) {
    return (
      <Navigate
        to={user.onboardingComplete ? "/descubrir" : "/onboarding"}
        replace
      />
    );
  }

  // A partir de aquí comienza el diseño del login


  return (
    <AuthLayout
      kicker="TU HISTORIA CONTINÚA"
      title="Qué gusto verte de nuevo."
      subtitle={
        <>
          Entra para descubrir nuevas historias y continuar
          las conversaciones que importan.
        </>
      }
      illustrationEyebrow="LAS HISTORIAS SIGUEN"
      illustrationQuote={
        <>
          “Hay conversaciones que siempre dan ganas de{" "}
          <em>continuar.</em>”
        </>
      }
      illustrationCaption="AÚN QUEDA MUCHO POR DESCUBRIR."
      illustrationBottom="Sin fotos. Con historias. Con intención."
    >
      <form
        className="form-stack flex flex-col gap-[9px]"
        onSubmit={handleSubmit}
        noValidate
      >
        {/* CORREO ELECTRÓNICO */}
        <label
          className="field-label"
          htmlFor="login-email"
        >
          Correo electrónico
        </label>

        <div className="input-wrap flex min-h-[56px] items-center gap-3 rounded-xl bg-white px-[14px] text-[#93838c]">
          <Icon name="mail" size={19} />

          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="tu@correo.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        {/* CONTRASEÑA */}
        <label
          className="field-label"
          htmlFor="login-password"
        >
          Contraseña
        </label>

        <div className="input-wrap flex min-h-[56px] items-center gap-3 rounded-xl bg-white px-[14px] text-[#93838c]">
          <Icon name="lock" size={19} />

          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Tu contraseña"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <button
            type="button"
            className="input-icon-button grid place-items-center rounded-md bg-transparent p-1 text-[#8d8089] transition-colors hover:text-[#493b49]"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={
              showPassword
                ? "Ocultar contraseña"
                : "Mostrar contraseña"
            }
          >
            <Icon
              name={showPassword ? "eye-off" : "eye"}
              size={19}
            />
          </button>
        </div>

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

        {/* BOTÓN PRINCIPAL */}
        <button
          type="submit"
          className="
            button button-accent button-block button-large
            mt-3 inline-flex w-full items-center justify-center
            gap-3 rounded-[14px] bg-[#ec764e]
            px-[22px] py-[17px] text-[14px] font-bold
            !text-[#211a20]
            shadow-[0_9px_23px_#ed775020]
            transition-[transform,background-color]
            duration-200
            hover:-translate-y-0.5 hover:bg-[#f28a66]
            focus-visible:outline-2
            focus-visible:outline-offset-2
            focus-visible:outline-[#bd674d]
          "
        >
          Entrar a Esencia
          <Icon name="arrow-right" size={20} />
        </button>
      </form>

      {/* ENLACE A REGISTRO */}
      <p className="auth-alt !mt-9 text-center text-[13px] text-[#73676f]">
        ¿Aún no tienes una cuenta?{" "}
        <Link to="/registro">
          Empieza tu historia
          <Icon name="arrow-up-right" size={15} />
        </Link>
      </p>
    </AuthLayout>
  );
}
