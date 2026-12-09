import { isEmail, readAuthError } from "@/features/account/authError";

test("maps field errors to friendly copy", () => {
  const out = readAuthError({ errors: [{ code: "form_password_incorrect", message: "x", meta: { paramName: "password" } }] });
  expect(out.fields.password).toBe("Wrong password. Try again or reset it.");
  expect(out.global).toBeNull();
});

test("an invalid email gets the email-specific message", () => {
  const out = readAuthError({ errors: [{ code: "form_param_format_invalid", message: "x", meta: { paramName: "email_address" } }] });
  expect(out.fields.email).toBe("Enter a valid email address.");
});

test("errors without a field become the global message, unknown codes keep the long message", () => {
  expect(readAuthError({ errors: [{ code: "too_many_requests", message: "x" }] }).global).toBe("Too many tries. Wait a minute, then try again.");
  expect(readAuthError({ errors: [{ code: "mystery", message: "short", longMessage: "Long text" }] }).global).toBe("Long text");
  expect(readAuthError({ code: "network_error", message: "x" }).global).toBe("Can't reach the sign-in service. Check your connection.");
  expect(readAuthError(null)).toEqual({ fields: {}, global: null });
});

test("isEmail", () => {
  expect(isEmail(" a@b.co ")).toBe(true);
  expect(isEmail("nope")).toBe(false);
});
