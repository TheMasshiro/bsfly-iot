export type AuthField = "email" | "password" | "code" | "firstName" | "lastName";
export type AuthErrors = { fields: Partial<Record<AuthField, string>>; global: string | null };

type ApiError = { code?: string; message?: string; longMessage?: string; meta?: { paramName?: string } };

const FIELD: Record<string, AuthField> = {
  identifier: "email",
  email_address: "email",
  password: "password",
  new_password: "password",
  code: "code",
  first_name: "firstName",
  last_name: "lastName",
};

const COPY: Record<string, string> = {
  form_password_incorrect: "Wrong password. Try again or reset it.",
  form_password_validation_failed: "Wrong password. Try again or reset it.",
  form_identifier_not_found: "No account uses this email. Create one instead.",
  form_identifier_exists: "This email already has an account. Sign in instead.",
  form_password_pwned: "This password showed up in a data breach. Pick a different one.",
  form_password_length_too_short: "Use at least 8 characters.",
  form_password_not_strong_enough: "Pick a stronger password.",
  form_code_incorrect: "That code is wrong. Check the email and try again.",
  verification_expired: "That code expired. Send a new one.",
  verification_failed: "Too many wrong codes. Send a new one.",
  form_param_nil: "Fill this in.",
  form_conditional_param_missing: "Fill this in.",
  form_param_format_invalid: "Check the format.",
  too_many_requests: "Too many tries. Wait a minute, then try again.",
  captcha_invalid: "We couldn't check that you're human. Reload the page and try again.",
  captcha_missing_token: "We couldn't check that you're human. Reload the page and try again.",
  strategy_for_user_invalid: "This account signs in with Google. Use Continue with Google.",
  network_error: "Can't reach the sign-in service. Check your connection.",
  session_exists: "You're already signed in.",
};

export const noErrors: AuthErrors = { fields: {}, global: null };

export function readAuthError(error: unknown): AuthErrors {
  if (!error) return noErrors;
  const list = (error as { errors?: ApiError[] }).errors;
  const items: ApiError[] = Array.isArray(list) && list.length > 0 ? list : [error as ApiError];
  const out: AuthErrors = { fields: {}, global: null };
  for (const item of items) {
    const param = item.meta?.paramName;
    const field = param ? FIELD[param] : undefined;
    const known = field === "email" && item.code === "form_param_format_invalid" ? "Enter a valid email address." : item.code ? COPY[item.code] : undefined;
    const text = known ?? item.longMessage ?? item.message ?? "Something went wrong. Try again.";
    if (field && !out.fields[field]) out.fields[field] = text;
    else if (!field && !out.global) out.global = text;
  }
  return out;
}

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
