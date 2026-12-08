
import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { AuthLayout } from "../../components/layout/AuthLayout";
import { Icon } from "../../components/ui";
import { ApiError } from "../../api/client";
import { useExperience } from "../../context/ExperienceContext";

type RegisterErrors = {
  email?: string;
  password?: string;
  birthDate?: string;
};

/**
 * Valida los datos antes de enviarlos al backend.
 * PostgreSQL y la API siguen siendo la fuente de verdad.
 */
function validateRegistration(
  email: string,
  password: string,
  birthDate: string,
): RegisterErrors {
  const errors: RegisterErrors = {};
  const normalizedEmail = email.trim();

  if (!normalizedEmail) {
    errors.email = "Introduce tu correo electrónico.";
  } else if (
    normalizedEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  ) {
    errors.email = "Introduce un correo electrónico válido.";
  }

  if (password.length < 8 || password.length > 72) {
    errors.password =
      "La contraseña debe tener entre 8 y 72 caracteres.";
  } else if (
    !/[A-Za-z]/.test(password) ||
    !/\d/.test(password)
  ) {
    errors.password =
      "Incluye al menos una letra y un número.";
  }

  if (!birthDate) {
    errors.birthDate = "Selecciona tu fecha de nacimiento.";
  } else {
    const date = new Date(`${birthDate}T00:00:00.000Z`);
    const now = new Date();

    const dateValid =
      /^\d{4}-\d{2}-\d{2}$/.test(birthDate) &&
      !Number.isNaN(date.getTime()) &&
      date.toISOString().slice(0, 10) === birthDate &&
      date.getUTCFullYear() >= 1900 &&
      date <= now;

    if (!dateValid) {
      errors.birthDate =
        "Selecciona una fecha de nacimiento válida.";
    } else {
      let age =
        now.getUTCFullYear() - date.getUTCFullYear();

      const monthDifference =
        now.getUTCMonth() - date.getUTCMonth();

      if (
        monthDifference < 0 ||
        (
          monthDifference === 0 &&
          now.getUTCDate() < date.getUTCDate()
        )
      ) {
        age -= 1;
      }

      if (age < 18) {
        errors.birthDate =
          "Debes tener al menos 18 años para registrarte.";
      }
    }
  }

  return errors;
}

export function RegisterPage() {
  const { register, user } = useExperience();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [birthDate, setBirthDate] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] =
    useState<RegisterErrors>({});

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (submitting) return;

    setError("");

    const validationErrors = validateRegistration(
      email,
      password,
      birthDate,
    );

    setFieldErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSubmitting(true);

    try {
      await register(
        email.trim().toLowerCase(),
        password,
        birthDate,
      );

      navigate("/onboarding", { replace: true });
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.code === "CONFLICT"
      ) {
        setFieldErrors({
          email:
            "Ya existe una cuenta con este correo electrónico.",
        });
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "No pudimos crear tu cuenta. Inténtalo nuevamente.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Si ya existe una cuenta autenticada,
  // no permitir crear otra desde esa sesión.
  if (user) {
    return (
      <Navigate
        to={
          user.onboardingComplete
            ? "/descubrir"
            : "/onboarding"
        }
        replace
      />
    );
  }

  return (
    <AuthLayout
      kicker="UNA HISTORIA POR DESCUBRIR"
      title="Mucho gusto."
      subtitle={
        <>
          La mejor forma de comenzar es siendo quien
          realmente eres y mostrando tu{" "}
          <strong className="font-semibold text-[#bf6d55]">
            esencia.
          </strong>
        </>
      }
      illustrationEyebrow="UN COMIENZO DIFERENTE"
      illustrationQuote={
        <>
          “Hay algo especial en conocer a alguien
          por lo que <em>tiene que contar.</em>”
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
        <label
          className="field-label"
          htmlFor="register-email"
        >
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
            onChange={(event) => {
              setEmail(event.target.value);
              setFieldErrors((previous) => ({
                ...previous,
                email: undefined,
              }));
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={
              fieldErrors.email
                ? "register-email-error"
                : undefined
            }
            disabled={submitting}
            required
          />
        </div>

        {fieldErrors.email && (
          <p
            id="register-email-error"
            className="text-[12px] text-[#aa3d43]"
            role="alert"
          >
            {fieldErrors.email}
          </p>
        )}

        {/* CONTRASEÑA */}
        <label
          className="field-label"
          htmlFor="register-password"
        >
          Crea una contraseña
        </label>

        <div className="input-wrap flex min-h-[56px] items-center gap-3 rounded-xl bg-white px-[14px] text-[#93838c]">
          <Icon name="lock" size={19} />

          <input
            id="register-password"
            type={
              showPassword ? "text" : "password"
            }
            autoComplete="new-password"
            placeholder="Tu contraseña"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setFieldErrors((previous) => ({
                ...previous,
                password: undefined,
              }));
            }}
            aria-invalid={
              Boolean(fieldErrors.password)
            }
            aria-describedby={
              fieldErrors.password
                ? "register-password-error password-hint"
                : "password-hint"
            }
            disabled={submitting}
            required
          />

          <button
            type="button"
            className="input-icon-button grid place-items-center rounded-md bg-transparent p-1 text-[#8d8089] transition-colors hover:text-[#493b49]"
            onClick={() =>
              setShowPassword((current) => !current)
            }
            disabled={submitting}
            aria-label={
              showPassword
                ? "Ocultar contraseña"
                : "Mostrar contraseña"
            }
          >
            <Icon
              name={
                showPassword ? "eye-off" : "eye"
              }
              size={19}
            />
          </button>
        </div>

        <p
          id="password-hint"
          className="mb-3 text-[11px] leading-relaxed text-[#8f838c]"
        >
          Usa entre 8 y 72 caracteres, incluyendo
          una letra y un número.
        </p>

        {fieldErrors.password && (
          <p
            id="register-password-error"
            className="text-[12px] text-[#aa3d43]"
            role="alert"
          >
            {fieldErrors.password}
          </p>
        )}

        {/* FECHA DE NACIMIENTO */}
        <label
          className="field-label"
          htmlFor="register-date"
        >
          Fecha de nacimiento
        </label>

        <div className="input-wrap flex min-h-[56px] items-center gap-3 rounded-xl bg-white px-[14px] text-[#93838c]">
          <Icon name="calendar" size={19} />

          <input
            id="register-date"
            type="date"
            autoComplete="bday"
            max={
              new Date().toISOString().slice(0, 10)
            }
            value={birthDate}
            onChange={(event) => {
              setBirthDate(event.target.value);
              setFieldErrors((previous) => ({
                ...previous,
                birthDate: undefined,
              }));
            }}
            aria-invalid={
              Boolean(fieldErrors.birthDate)
            }
            aria-describedby={
              fieldErrors.birthDate
                ? "register-date-error birthdate-hint"
                : "birthdate-hint"
            }
            disabled={submitting}
            required
          />
        </div>

        <p
          id="birthdate-hint"
          className="mb-3 text-[11px] leading-relaxed text-[#8f838c]"
        >
          Esencia es un espacio para personas
          mayores de 18 años.
        </p>

        {fieldErrors.birthDate && (
          <p
            id="register-date-error"
            className="text-[12px] text-[#aa3d43]"
            role="alert"
          >
            {fieldErrors.birthDate}
          </p>
        )}

        {/* ERROR GENERAL DEL SERVIDOR */}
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
          disabled={submitting}
          className="button button-accent button-large button-block mt-3 inline-flex w-full items-center justify-center gap-3 rounded-[14px] bg-[#ec764e] px-[22px] py-[17px] text-[14px] font-bold !text-[#211a20] shadow-[0_9px_23px_#ed775020] transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-[#f28a66] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#bd674d] disabled:opacity-60"
        >
          {submitting
            ? "Creando tu cuenta..."
            : "Crear mi espacio"}

          <Icon name="arrow-right" size={20} />
        </button>
      </form>

      {/* ENLACE AL LOGIN */}
      <p className="auth-alt !mt-9 text-center text-[13px] text-[#73676f]">
        ¿Ya tienes una cuenta?{" "}
        <Link to="/ingresar">
          Inicia sesión
          <Icon
            name="arrow-up-right"
            size={15}
          />
        </Link>
      </p>
    </AuthLayout>
  );
}
