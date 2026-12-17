export async function api(path = "", body, method = "POST", file) {
  const response = await fetch("/api/platform" + path, {
    cache: "no-store",
    signal: AbortSignal.timeout(130000),
    ...(file
      ? {
          method: "POST",
          headers: {
            "Content-Type": "application/octet-stream",
            "X-File-Name": encodeURIComponent(file.name),
          },
          body: file,
        }
      : body
        ? {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }
        : {}),
  });
  const result = await response.json();
  if (!response.ok)
    throw new Error(
      response.status === 401
        ? "Sesión vencida. Inicia sesión en otra pestaña."
        : result.error || "No se pudo completar la operación.",
    );
  return result;
}
export const projectLink = (id, section = "") =>
  "/?project=" +
  encodeURIComponent(id) +
  "&section=" +
  encodeURIComponent(section);
