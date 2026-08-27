import { getEnvironment } from "@/config/env";

interface ApiErrorBody {
  error?: string;
  message?: string;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const { webUrl } = getEnvironment();
  const response = await fetch(`${webUrl}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...init?.headers
    }
  });

  const body = (await response.json().catch(() => ({}))) as T & ApiErrorBody;
  if (!response.ok) {
    throw new Error(body.error || body.message || `Request failed (${response.status})`);
  }
  return body;
}

export function getPublicApi<T>(path: string): Promise<T> {
  return request<T>(path);
}

export function sendPhoneOtp(phone: string) {
  return request<{ ok: true }>("/api/phone-otp/send", {
    method: "POST",
    body: JSON.stringify({ phone })
  });
}

export function verifyPhoneOtp(phone: string, code: string) {
  return request<{ access_token: string; refresh_token: string }>("/api/phone-otp/verify", {
    method: "POST",
    body: JSON.stringify({ phone, code })
  });
}

export function submitFeedback(uid: string, survey: Record<string, string | number>) {
  return request<{ ok: true }>("/api/feedback", {
    method: "POST",
    body: JSON.stringify({ uid, survey })
  });
}
