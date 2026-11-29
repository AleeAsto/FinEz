export async function apiRequest<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method, credentials: "same-origin", cache: "no-store",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "No se pudo completar la solicitud.");
  return result as T;
}

export function registrationAttempt() {
  let previous = "";
  let id = "";
  return (input: { email: string; store: unknown }) => {
    const fingerprint = JSON.stringify([input.email, input.store]);
    if (fingerprint !== previous) { id = crypto.randomUUID(); previous = fingerprint; }
    return id;
  };
}
