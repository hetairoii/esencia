
import { useState, type FormEvent } from "react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import { Brand, Icon, Tag } from "../../components/ui";
import { CityPicker } from "../../components/ui/CityPicker";
import { useExperience } from "../../context/ExperienceContext";
import type { Preferences, ProfileForm } from "../../types";
import {
  canonicalCity,
  isSupportedCity,
} from "../../utils/cities";

const steps = [
  {
    eyebrow: "01 / LO ESENCIAL",
    title: "¿Cómo quieres que te conozcan?",
    subtitle:
      "El primer paso no es una foto. Son algunas pistas sobre quién eres.",
  },
  {
    eyebrow: "02 / TU HISTORIA",
    title: "Detrás de cada persona, una historia.",
    subtitle:
      "Cuéntanos qué te mueve. No necesitas impresionar a nadie, solo ser tú.",
  },
  {
    eyebrow: "03 / LO QUE IMPORTA",
    title: "Las mejores conexiones empiezan con palabras.",
    subtitle:
      "Elige intereses y responde esas preguntas que te gustaría que alguien te hiciera.",
  },
  {
    eyebrow: "04 / TU UNIVERSO",
    title: "Conoce a personas que encajen contigo.",
    subtitle:
      "Las preferencias funcionan en ambos sentidos: queremos conexiones con sentido.",
  },
];

const genderOptions = [
  { value: "mujer", label: "Mujer" },
  { value: "hombre", label: "Hombre" },
  { value: "no_binario", label: "No binario" },
  { value: "otro", label: "Prefiero otro término" },
];

const seekingOptions = [
  { value: "todos", label: "Todos los géneros" },
  { value: "mujer", label: "Mujeres" },
  { value: "hombre", label: "Hombres" },
  { value: "no_binario", label: "Personas no binarias" },
  { value: "otro", label: "Otro género" },
];

export function OnboardingPage() {
  // Estado y catálogos que provienen de la API real.
  const {
    user,
    saveProfile,
    prompts,
    interests,
    catalogsLoading,
  } = useExperience();

  const navigate = useNavigate();
  const [params] = useSearchParams();

  const isEdit = params.get("edit") === "1";

  const from = params.get("from");

  const returnTo =
    from === "descubrir"
      ? "/descubrir"
      : from === "ajustes"
        ? "/ajustes"
        : "/perfil";


  const [step, setStep] = useState(() => {
    // Los usuarios nuevos siempre comienzan por la etapa 01.
    if (!isEdit) return 0;

    // Los perfiles existentes pueden abrir una etapa específica.
    // Por ejemplo: /onboarding?edit=1&step=4
    const requestedStep = Number(params.get("step"));

    if (
      Number.isInteger(requestedStep) &&
      requestedStep >= 1 &&
      requestedStep <= 4
    ) {
      return requestedStep - 1;
    }

    return 0;
  });

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Información inicial del usuario.
  const [form, setForm] = useState<ProfileForm>(
    () =>
      user?.profile ?? {
        alias: "",
        city: "",
        gender: "mujer",
        lookingForGender: "todos",
        relationshipType: "relacion_seria",
        bio: "",
        interests: [],
        answers: [],
      }
  );

  const [preferences, setPreferences] = useState<Preferences>(
    () =>
      user?.preferences ?? {
        minAge: 22,
        maxAge: 35,
        city: "",
        lookingForGender: "todos",
      }
  );

  const currentStep = steps[step] ?? steps[0]!;

  // Actualizar un campo del perfil.
  const setField = <K extends keyof ProfileForm,>(
    key: K,
    value: ProfileForm[K]
  ) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  // Actualizar las preferencias.
  const setPreference = <K extends keyof Preferences,>(
    key: K,
    value: Preferences[K]
  ) => {
    setPreferences((current) => ({
      ...current,
      [key]: value,
    }));
  };

  // Seleccionar o quitar un interés del catálogo real.
  const toggleInterest = (value: string) => {
    if (saving) return;

    setForm((current) => ({
      ...current,
      interests: current.interests.includes(value)
        ? current.interests.filter(
          (interest) => interest !== value
        )
        : current.interests.length >= 10
          ? current.interests
          : [...current.interests, value],
    }));
  };

  // Seleccionar o quitar una pregunta con su UUID real.
  const togglePrompt = (promptId: string) => {
    if (saving) return;

    setForm((current) => ({
      ...current,
      answers: current.answers.some(
        (answer) => answer.promptId === promptId
      )
        ? current.answers.filter(
          (answer) => answer.promptId !== promptId
        )
        : current.answers.length >= 5
          ? current.answers
          : [
            ...current.answers,
            { promptId, answer: "" },
          ],
    }));
  };

  // Guardar el texto de una respuesta.
  const updateAnswer = (
    promptId: string,
    answer: string
  ) => {
    setForm((current) => ({
      ...current,
      answers: current.answers.map((item) =>
        item.promptId === promptId
          ? { ...item, answer }
          : item
      ),
    }));
  };

  // Validar cada paso antes de continuar.
  const verify = (): string => {
    if (
      step === 0 &&
      (
        form.alias.trim().length < 2 ||
        !isSupportedCity(form.city) ||
        !form.gender ||
        !form.relationshipType
      )
    ) {
      return "Indica un alias válido y selecciona una ciudad de la lista.";
    }

    if (
      step === 1 &&
      form.bio.trim().length < 300
    ) {
      return `Tu biografía necesita ${300 - form.bio.trim().length
        } caracteres más para ser descubrible.`;
    }

    if (step === 2) {
      if (
        catalogsLoading ||
        prompts.length === 0 ||
        interests.length === 0
      ) {
        return "El catálogo de preguntas e intereses no está disponible. Comprueba la conexión con la API.";
      }

      if (
        form.answers.filter(
          (item) => item.answer.trim()
        ).length < 3
      ) {
        return "Responde al menos tres preguntas para continuar.";
      }

      const validPromptIds = new Set(
        prompts.map((prompt) => prompt.id)
      );

      if (
        form.answers.some(
          (item) => !validPromptIds.has(item.promptId)
        )
      ) {
        return "Hay una pregunta que ya no está disponible. Revisa tus respuestas.";
      }
    }

    if (
      step === 3 &&
      (
        preferences.minAge < 18 ||
        preferences.maxAge < preferences.minAge ||
        preferences.maxAge > 120 ||
        !isSupportedCity(preferences.city) ||
        !preferences.lookingForGender
      )
    ) {
      return "Revisa el rango de edades y selecciona una ciudad disponible.";
    }

    return "";
  };

  // Navegar por el onboarding y guardar en el backend.
  const next = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");

    if (saving) return;

    const issue = verify();

    if (issue) {
      setError(issue);
      return;
    }

    // Los primeros tres pasos solo modifican el formulario.
    if (step < 3) {
      setStep((current) => current + 1);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

      return;
    }

    // El último paso guarda los datos en PostgreSQL.
    setSaving(true);

    try {
      await saveProfile(
        {
          ...form,
          city: canonicalCity(form.city),
        },
        {
          ...preferences,
          city: canonicalCity(preferences.city),
        }
      );

      // Navegar cuando el servidor confirme el guardado.

      navigate(
        isEdit ? returnTo : "/descubrir",
        { replace: true }
      );

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo guardar tu perfil."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="onboarding-page min-h-[100vh] bg-[color:#221b27]">
      {/* ENCABEZADO */}
      <header className="onboard-header site-container mx-auto h-[98px] flex items-center justify-between text-[color:#ded1da]">
        <Brand light />

        <span>
          CREANDO TU ESENCIA
          <b>{step + 1} / 4</b>
        </span>

        {isEdit && (
          <Link
            to={returnTo}
            className="onboard-exit flex items-center gap-[6px] text-[12px]"
          >
            <Icon name="x" size={17} />
            Salir
          </Link>
        )}
      </header>

      {/* BARRA DE PROGRESO */}
      <div className="onboard-progress w-full h-[3px] bg-[color:#ffffff19]">
        <span
          style={{
            width: `${((step + 1) / 4) * 100}%`,
          }}
        />
      </div>

      <main className="onboard-layout site-container mx-auto grid grid-cols-[.85fr_1.15fr] gap-[80px] pt-[83px] pb-[90px]">
        {/* PANEL IZQUIERDO */}
        <aside className="onboard-side text-[color:#fff8f2] relative">
          <span className="eyebrow light-eyebrow inline-flex items-center gap-[10px] text-[10.5px] tracking-[.17em] font-[780] uppercase text-[color:#fac0a9]">
            <span className="eyebrow-line h-[1px] w-[25px] bg-[color:currentColor] inline-block" />
            UN ESPACIO PARA SER TÚ
          </span>

          <div className="onboard-side-glyph text-[126px] text-[color:#dc7f7d] leading-[1] m-[37px_0_25px]">
            <Icon name="quote" size={72} />
          </div>

          <h2>
            Lo auténtico
            <br />
            siempre <em>conecta.</em>
          </h2>

          <p>
            No hay fotos que subir ni primeras impresiones
            que editar. Aquí tu historia es la protagonista.
          </p>

          <div className="onboard-stages mt-[54px] grid gap-[9px]">
            {steps.map((item, index) => (
              <button
                key={item.eyebrow}
                type="button"
                className={`stage-item ${index === step ? "current" : ""
                  } ${index < step ? "completed" : ""
                  }`}

                onClick={() => {
                  // Al editar, todas las etapas son accesibles.
                  // En el registro inicial se mantiene el orden obligatorio.
                  if (!saving && (isEdit || index < step)) {
                    setStep(index);
                    setError("");

                    window.scrollTo({
                      top: 0,
                      behavior: "smooth",
                    });
                  }
                }}

              >
                <span>
                  {index < step ? (
                    <Icon name="check" size={16} />
                  ) : (
                    String(index + 1).padStart(2, "0")
                  )}
                </span>

                <span>
                  {
                    [
                      "Sobre ti",
                      "Tu biografía",
                      "Intereses y preguntas",
                      "Preferencias",
                    ][index]
                  }
                </span>
              </button>
            ))}
          </div>
        </aside>

        {/* FORMULARIO DERECHO */}
        <section className="onboard-form-area min-w-[0]">
          <div className="onboard-form-card bg-[color:#fcfaf6] p-[clamp(27px,4.7vw,60px)] rounded-[25px] min-h-[660px] shadow-[0_20px_90px_#0002]">
            <div className="eyebrow inline-flex items-center gap-[10px] text-[10.5px] tracking-[.17em] font-[780] uppercase text-[color:#a35b48]">
              <span className="eyebrow-line h-[1px] w-[25px] bg-[color:currentColor] inline-block" />
              {currentStep.eyebrow}
            </div>

            <h1>{currentStep.title}</h1>

            <p className="onboard-subtitle text-[color:#81777f] text-[13.5px] leading-[1.7] mb-[37px]">
              {currentStep.subtitle}
            </p>

            <form onSubmit={next}>
              {/* PASO 1: DATOS PERSONALES */}
              {step === 0 && (
                <div className="onboard-fields flex flex-col gap-[12px]">
                  <label
                    className="field-label text-[12.5px] font-[770] text-[color:#3b333b] block mb-[5px]"
                    htmlFor="alias"
                  >
                    Tu alias
                  </label>

                  <input
                    className="field-input"
                    id="alias"
                    placeholder="¿Cómo te llamamos?"
                    maxLength={50}
                    value={form.alias}
                    onChange={(event) =>
                      setField("alias", event.target.value)
                    }
                  />

                  <p className="field-hint text-[11px] text-[color:#8f838c] m-[0_0_12px] leading-[1.6]">
                    Puede ser tu nombre o como te guste
                    que te conozcan.
                  </p>

                  <label
                    className="field-label text-[12.5px] font-[770] text-[color:#3b333b] block mb-[5px]"
                    htmlFor="city"
                  >
                    Ciudad
                  </label>

                  <CityPicker
                    id="city"
                    value={form.city}
                    onChange={(city) => {
                      setField("city", city);

                      if (!preferences.city) {
                        setPreference("city", city);
                      }
                    }}
                  />

                  <label
                    className="field-label text-[12.5px] font-[770] text-[color:#3b333b] block mb-[5px]"
                    htmlFor="gender"
                  >
                    Tu género
                  </label>

                  <select
                    className="field-input"
                    id="gender"
                    value={form.gender}
                    onChange={(event) =>
                      setField("gender", event.target.value)
                    }
                  >
                    {genderOptions.map((option) => (
                      <option
                        key={option.value}
                        value={option.value}
                      >
                        {option.label}
                      </option>
                    ))}
                  </select>

                  <label
                    className="field-label text-[12.5px] font-[770] text-[color:#3b333b] block mb-[5px]"
                    htmlFor="relationship"
                  >
                    ¿Qué te gustaría encontrar?
                  </label>

                  <select
                    className="field-input"
                    id="relationship"
                    value={form.relationshipType}
                    onChange={(event) =>
                      setField(
                        "relationshipType",
                        event.target.value
                      )
                    }
                  >
                    <option value="relacion_seria">
                      Una relación seria
                    </option>
                    <option value="conocer_personas">
                      Conocer personas sin prisa
                    </option>
                    <option value="amistad">
                      Amistad y conexión
                    </option>
                    <option value="no_lo_se">
                      Descubrirlo en el camino
                    </option>
                  </select>
                </div>
              )}

              {/* PASO 2: BIOGRAFÍA */}
              {step === 1 && (
                <div className="onboard-fields flex flex-col gap-[12px]">
                  <label
                    className="field-label text-[12.5px] font-[770] text-[color:#3b333b] block mb-[5px]"
                    htmlFor="bio"
                  >
                    Escribe tu biografía
                  </label>

                  <textarea
                    className="field-textarea bio-textarea resize-y min-h-[115px] leading-[1.6] h-[250px]"
                    id="bio"
                    maxLength={2000}
                    value={form.bio}
                    onChange={(event) =>
                      setField("bio", event.target.value)
                    }
                    placeholder="Me apasiona... Creo que una conexión bonita empieza cuando... Mi plan favorito sería..."
                  />

                  <div className="counter-row flex justify-between items-center gap-[10px] text-[color:#9c9197] text-[10.5px]">
                    <span
                      className={
                        form.bio.trim().length >= 300
                          ? "counter-success"
                          : ""
                      }
                    >
                      {form.bio.trim().length} / 300
                      caracteres mínimos
                      {form.bio.trim().length >= 300 && (
                        <Icon name="check" size={16} />
                      )}
                    </span>

                    <span>Máximo 2000</span>
                  </div>

                  <div className="writing-tip">
                    <Icon name="quote" size={20} />

                    <p>
                      <strong>Un tip de Esencia</strong>
                      <br />
                      Habla de lo que te hace reír, de una
                      idea que te obsesiona o de lo que
                      valoras. Escribe como si conversaras
                      con alguien interesante.
                    </p>
                  </div>
                </div>
              )}

              {/* PASO 3: INTERESES Y PREGUNTAS REALES */}
              {step === 2 && (
                <div className="onboard-fields flex flex-col gap-[12px]">
                  {catalogsLoading && (
                    <p role="status">
                      Cargando intereses y preguntas...
                    </p>
                  )}

                  {!catalogsLoading &&
                    (!prompts.length ||
                      !interests.length) && (
                      <p
                        role="alert"
                        className="field-error"
                      >
                        No se pudo cargar el catálogo del
                        servidor. Comprueba que la API
                        esté funcionando y que Prisma
                        tenga los datos iniciales.
                      </p>
                    )}

                  <div className="field-label-line flex justify-between items-center mt-[10px]">
                    <span className="field-label text-[12.5px] font-[770] text-[color:#3b333b] block mb-[5px]">
                      Tus intereses
                    </span>
                    <span>
                      {form.interests.length}/10
                      seleccionados
                    </span>
                  </div>

                  <div className="interests-picker flex flex-wrap gap-[8px]">
                    {interests.map((interest) => (
                      <Tag
                        key={interest.id}
                        active={form.interests.includes(
                          interest.name
                        )}
                        onClick={() =>
                          toggleInterest(interest.name)
                        }
                      >
                        {form.interests.includes(
                          interest.name
                        ) && (
                            <Icon name="check" size={14} />
                          )}
                        {" "}
                        {interest.name}
                      </Tag>
                    ))}
                  </div>

                  <div className="field-label-line prompt-label flex justify-between items-center mt-[30px]">
                    <span className="field-label text-[12.5px] font-[770] text-[color:#3b333b] block mb-[5px]">
                      Preguntas que te representan
                    </span>
                    <span>
                      {
                        form.answers.filter(
                          (item) => item.answer.trim()
                        ).length
                      }
                      /3 mínimo · 5 máximo
                    </span>
                  </div>

                  <div className="prompt-selector grid gap-[8px] max-h-[360px] overflow-y-auto pr-[5px]">
                    {prompts.map((prompt) => {
                      const answer = form.answers.find(
                        (item) =>
                          item.promptId === prompt.id
                      );

                      return (
                        <div
                          className={`prompt-picker-card ${answer ? "prompt-picked" : ""
                            }`}
                          key={prompt.id}
                        >
                          <button
                            className="prompt-picker-title w-full flex items-center justify-between gap-[15px] text-left p-[13px_16px] text-[12px] font-[700] text-[color:#4b424b]"
                            type="button"
                            onClick={() =>
                              togglePrompt(prompt.id)
                            }
                            aria-expanded={Boolean(answer)}
                          >
                            <span>{prompt.text}</span>
                            <Icon
                              name={
                                answer ? "x" : "plus"
                              }
                              size={18}
                            />
                          </button>

                          {answer && (
                            <textarea
                              className="field-textarea prompt-answer-input resize-y leading-[1.6] m-[0_15px_13px] min-h-[80px]"
                              placeholder="Tu respuesta auténtica…"
                              value={answer.answer}
                              onChange={(event) =>
                                updateAnswer(
                                  prompt.id,
                                  event.target.value
                                )
                              }
                              rows={3}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* PASO 4: PREFERENCIAS */}
              {step === 3 && (
                <div className="onboard-fields flex flex-col gap-[12px]">
                  <div className="pref-hint">
                    <Icon name="shield" size={23} />

                    <p>
                      <strong>
                        Una conexión en ambos sentidos.
                      </strong>
                      <br />
                      Tus preferencias ayudan a mostrar
                      perfiles compatibles. No compartiremos
                      tu fecha de nacimiento exacta.
                    </p>
                  </div>

                  <label
                    className="field-label text-[12.5px] font-[770] text-[color:#3b333b] block mb-[5px]"
                    htmlFor="pref-city"
                  >
                    Ciudad donde quieres descubrir personas
                  </label>

                  <CityPicker
                    id="pref-city"
                    value={preferences.city}
                    onChange={(city) =>
                      setPreference("city", city)
                    }
                  />

                  <div className="age-row grid grid-cols-[1fr_1fr] gap-[14px]">
                    <div>
                      <label
                        className="field-label text-[12.5px] font-[770] text-[color:#3b333b] block mb-[5px]"
                        htmlFor="min-age"
                      >
                        Edad mínima
                      </label>

                      <input
                        className="field-input"
                        type="number"
                        min={18}
                        max={120}
                        id="min-age"
                        value={preferences.minAge}
                        onChange={(event) =>
                          setPreference(
                            "minAge",
                            Number(event.target.value)
                          )
                        }
                      />
                    </div>

                    <div>
                      <label
                        className="field-label text-[12.5px] font-[770] text-[color:#3b333b] block mb-[5px]"
                        htmlFor="max-age"
                      >
                        Edad máxima
                      </label>

                      <input
                        className="field-input"
                        type="number"
                        min={18}
                        max={120}
                        id="max-age"
                        value={preferences.maxAge}
                        onChange={(event) =>
                          setPreference(
                            "maxAge",
                            Number(event.target.value)
                          )
                        }
                      />
                    </div>
                  </div>

                  <label
                    className="field-label text-[12.5px] font-[770] text-[color:#3b333b] block mb-[5px]"
                    htmlFor="seeking"
                  >
                    Me gustaría conocer
                  </label>

                  <select
                    className="field-input"
                    id="seeking"
                    value={preferences.lookingForGender}
                    onChange={(event) =>
                      setPreference(
                        "lookingForGender",
                        event.target.value
                      )
                    }
                  >
                    {seekingOptions.map((option) => (
                      <option
                        key={option.value}
                        value={option.value}
                      >
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* MENSAJE DE ERROR */}
              {error && (
                <p
                  className="field-error flex items-start gap-[8px] text-[12px] text-[color:#aa3d43] bg-[color:#fff0ef] p-[10px_13px] rounded-[10px] m-[5px_0]"
                  role="alert"
                >
                  <Icon name="alert" size={16} />
                  {error}
                </p>
              )}

              {/* BOTONES DE NAVEGACIÓN */}
              <div className="onboard-buttons flex justify-between gap-[15px] mt-[35px]">
                <button
                  className="button button-outline button-large inline-flex justify-center items-center gap-[12px] font-[750] leading-[1.35] whitespace-nowrap p-[17px_22px] text-[14px] rounded-[14px] bg-[color:white] text-[color:var(--ink)] border-[color:#e1d9d6]"
                  type="button"
                  disabled={step === 0 || saving}
                  onClick={() => {
                    setStep((current) =>
                      Math.max(0, current - 1)
                    );
                    setError("");
                  }}
                >
                  <Icon name="arrow-left" size={18} />
                  Atrás
                </button>

                <button
                  className="button button-accent button-large inline-flex justify-center items-center gap-[12px] font-[750] leading-[1.35] whitespace-nowrap p-[17px_22px] text-[14px] rounded-[14px] bg-[color:var(--accent)] text-[color:#1f1516] shadow-[0_9px_23px_#ed775020]"
                  type="submit"
                  disabled={
                    saving ||
                    ((step === 2 || step === 3) && catalogsLoading)
                  }
                >
                  {saving
                    ? "Guardando..."
                    : step === 3
                      ? isEdit
                        ? "Guardar cambios"
                        : "Empezar a descubrir"
                      : "Continuar"}

                  <Icon name="arrow-right" size={19} />
                </button>
              </div>
            </form>
          </div>

          <p className="onboard-safe flex gap-[7px] items-center justify-center text-[color:#bdaeb9] text-[10px] pt-[19px]">
            <Icon name="lock" size={15} />
            No se solicitan fotografías personales.
            Tu historia es suficiente.
          </p>
        </section>
      </main>
    </div>
  );
}
