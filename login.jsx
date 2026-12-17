import { h, render } from "preact";
import { useState } from "preact/hooks";
import { ArrowRight, Check, Eye, EyeOff, ShieldCheck } from "lucide-preact";
import { renderSVG } from "uqr";
import { Brand } from "./Brand";
import { authRequest, signOut } from "./access";

const steps = {
  login: [
    "Iniciar sesión",
    "Accede al expediente compartido con tu cuenta de Baroli.",
    "Continuar",
  ],
  setup: [
    "Configura tu autenticador",
    "Escanea el QR con tu aplicación de autenticación e introduce el código que aparece en tu teléfono.",
    "Activar y verificar",
  ],
  verify: [
    "Verifica tu identidad",
    "Introduce el código de seis dígitos que muestra tu aplicación de autenticación.",
    "Verificar",
  ],
  backup: [
    "Usa un código de recuperación",
    "Introduce uno de los códigos que guardaste al configurar tu cuenta.",
    "Verificar",
  ],
  codes: [
    "Guarda tus códigos de recuperación",
    "Guárdalos en un lugar seguro. Cada código permite entrar una vez si pierdes acceso a tu autenticador.",
    "Abrir expediente",
  ],
};

function Login() {
  const [step, change] = useState("login");
  const [setup, configure] = useState(null);
  const [codes, keepCodes] = useState([]);
  const [busy, wait] = useState(false);
  const [visible, reveal] = useState(false);
  const [error, warn] = useState("");
  const [title, subtitle, action] = steps[step];

  function go(next) {
    warn("");
    reveal(false);
    change(next);
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    wait(true);
    warn("");
    try {
      if (step === "codes") return location.replace("/");
      if (step === "login") {
        const password = fields.get("password");
        const result = await authRequest("sign-in/email", {
          username: fields.get("username").trim(),
          password,
        });
        if (!result.enroll) return go("verify");
        const { uri, codes } = await authRequest("two-factor/enable", {
          password,
        });
        configure({
          secret: new URL(uri).searchParams.get("secret"),
          qr:
            "data:image/svg+xml," +
            encodeURIComponent(renderSVG(uri, { border: 4 })),
        });
        keepCodes(codes);
        return go("setup");
      }
      const path =
        step === "backup"
          ? "two-factor/verify-backup-code"
          : "two-factor/verify-totp";
      await authRequest(path, { code: fields.get("code").trim() });
      if (step === "setup") {
        configure(null);
        return go("codes");
      }
      location.replace("/");
    } catch (err) {
      if (err.status === 429)
        warn("Demasiados intentos. Espera unos minutos y vuelve a intentarlo.");
      else if (
        err.message === "INVALID_TWO_FACTOR_COOKIE" ||
        err.message === "TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE" ||
        err.status === 409
      ) {
        go("login");
        warn("La verificación caducó. Inicia sesión de nuevo.");
      } else if (!err.status || err.status >= 500)
        warn("No pudimos conectar con el servidor. Inténtalo de nuevo.");
      else if (step === "login") warn("Revisa tu usuario y contraseña.");
      else warn("Código incorrecto o vencido. Inténtalo de nuevo.");
    } finally {
      wait(false);
    }
  }

  async function reset() {
    wait(true);
    try {
      await signOut();
      configure(null);
      keepCodes([]);
      go("login");
    } catch {
      warn("No se pudo cancelar el acceso. Inténtalo de nuevo.");
    } finally {
      wait(false);
    }
  }

  return (
    <main class="login-page">
      <section class="login-panel">
        <Brand />
        <h1>{title}</h1>
        <p>{subtitle}</p>
        <form key={step} onSubmit={submit}>
          {step === "login" && (
            <div>
              <label>
                Usuario
                <input
                  name="username"
                  autoComplete="username"
                  required
                  autoCapitalize="none"
                  spellCheck={false}
                  autoFocus
                />
              </label>
              <div class="login-password">
                <label>
                  Contraseña
                  <input
                    name="password"
                    type={visible ? "text" : "password"}
                    autoComplete="current-password"
                    required
                  />
                </label>
                <button
                  type="button"
                  aria-label={
                    visible ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                  onClick={() => reveal(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </div>
          )}
          {step === "setup" && (
            <div class="login-qr">
              <img
                src={setup.qr}
                alt="Código QR para vincular tu autenticador"
              />
              <details>
                <summary>Introducir clave manualmente</summary>
                <code>{setup.secret}</code>
              </details>
            </div>
          )}
          {step === "codes" ? (
            <div>
              <div class="login-codes">
                {codes.map((code) => (
                  <code key={code}>{code}</code>
                ))}
              </div>
              <label class="tick">
                <input type="checkbox" required /> Ya guardé mis códigos
              </label>
            </div>
          ) : (
            step !== "login" && (
              <label>
                {step === "backup"
                  ? "Código de recuperación"
                  : "Código de verificación"}
                <input
                  name="code"
                  autoFocus
                  autoComplete="one-time-code"
                  required
                  spellCheck={false}
                  autoCapitalize="none"
                  inputMode={step === "backup" ? "text" : "numeric"}
                  pattern={step === "backup" ? undefined : "[0-9]{6}"}
                  placeholder={step === "backup" ? "XXXXX-XXXXX" : "000000"}
                />
              </label>
            )
          )}
          {error && (
            <p class="login-error" role="alert">
              {error}
            </p>
          )}
          <button disabled={busy} class="primary" type="submit">
            {busy ? "Un momento…" : action}
            {step === "login" ? (
              <ArrowRight />
            ) : step === "codes" ? (
              <Check />
            ) : (
              <ShieldCheck />
            )}
          </button>
          {(step === "verify" || step === "backup") && (
            <button
              type="button"
              disabled={busy}
              class="link"
              onClick={() => go(step === "verify" ? "backup" : "verify")}
            >
              {step === "verify"
                ? "Usar código de recuperación"
                : "Usar aplicación de autenticación"}
            </button>
          )}
          {step !== "login" && step !== "codes" && (
            <button type="button" disabled={busy} onClick={reset}>
              Volver al inicio de sesión
            </button>
          )}
        </form>
      </section>
    </main>
  );
}

render(<Login />, document.getElementById("app"));
