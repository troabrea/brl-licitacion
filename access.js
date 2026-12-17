export async function authRequest(path, body = {}) {
  const response = await fetch("/api/auth/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.code || "AUTH_FAILED");
    error.status = response.status;
    throw error;
  }
  return result;
}

export const signOut = () => authRequest("sign-out");
