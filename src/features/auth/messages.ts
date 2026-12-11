// Mensajes de F1 para el usuario: qué pasó y qué puede hacer. Nunca revelan si un correo existe.

const MESSAGES: Readonly<Record<string, string>> = {
  credenciales:
    "El correo o la contraseña no coinciden. Revísalos e intenta de nuevo.",
  correo_sin_verificar:
    "Aún no verificas tu correo. Abre el enlace que te enviamos o pide uno nuevo.",
  cuenta_suspendida:
    "Tu cuenta está suspendida. Escribe a la Unidad de Empleabilidad para revisarla.",
  correo_registrado:
    "Ya existe una cuenta con este correo. Ingresa o recupera tu contraseña.",
  terminos_no_aceptados:
    "Para crear la cuenta debes aceptar los términos y la política de privacidad.",
  enlace_invalido:
    "Este enlace de verificación no es válido. Pide uno nuevo desde la pantalla de ingreso.",
  enlace_vencido:
    "Este enlace venció (dura 24 horas). Te enviamos uno nuevo con el botón de abajo.",
  enlace_usado:
    "Este enlace ya se usó y tu correo está verificado. Ya puedes ingresar.",
  codigo_incorrecto:
    "El código no coincide. Revisa los 6 dígitos e intenta de nuevo.",
  codigo_vencido:
    "El código venció. Vuelve a ingresar tu correo y contraseña para recibir otro.",
  correo_no_encontrado:
    "Si el correo está registrado, te enviamos un nuevo enlace.",
  ya_verificado: "Este correo ya está verificado. Ya puedes ingresar.",
};

const TIME_FORMAT = new Intl.DateTimeFormat("es-EC", {
  hour: "2-digit",
  minute: "2-digit",
});

export function authMessage(error: string, until?: string): string {
  if (error === "cuenta_bloqueada") {
    const time = until ? TIME_FORMAT.format(new Date(until)) : "unos minutos";
    return `Por seguridad bloqueamos el ingreso tras 5 intentos fallidos. Vuelve a intentar a las ${time}.`;
  }
  return (
    MESSAGES[error] ??
    "No pudimos completar la acción. Intenta de nuevo en un momento."
  );
}
