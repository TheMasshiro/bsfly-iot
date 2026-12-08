import { type ReactNode, useSyncExternalStore } from "react";

import { storage } from "@/platform/storage";

const KEY = "demo-session";
const listeners = new Set<() => void>();

const isSignedIn = () => storage.getItem(KEY) !== "0";

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const setSignedIn = (on: boolean) => {
  storage.setItem(KEY, on ? "1" : "0");
  listeners.forEach((listener) => listener());
};

export const signIn = () => setSignedIn(true);
export const signOut = () => setSignedIn(false);

const useSession = () => useSyncExternalStore(subscribe, isSignedIn);

const user = {
  id: "demo-user",
  fullName: "Juan Dela Cruz",
  firstName: "Juan",
  imageUrl: "",
  primaryEmailAddress: { emailAddress: "juan@farm.local" },
};

const getToken = async () => "demo-token";

export const ClerkProvider = ({ children }: { children?: ReactNode } & Record<string, unknown>) => <>{children}</>;

export const Show = ({ when, children }: { when: "signed-in" | "signed-out"; children?: ReactNode }) => {
  const signedIn = useSession();
  return (when === "signed-in") === signedIn ? <>{children}</> : null;
};

export const SignedIn = ({ children }: { children?: ReactNode }) => <Show when="signed-in">{children}</Show>;
export const SignedOut = ({ children }: { children?: ReactNode }) => <Show when="signed-out">{children}</Show>;

export const useUser = () => {
  const signedIn = useSession();
  return { user: signedIn ? user : null, isLoaded: true, isSignedIn: signedIn };
};

export const useAuth = () => {
  const signedIn = useSession();
  return { getToken, isLoaded: true, isSignedIn: signedIn, userId: signedIn ? user.id : null, signOut: async () => signOut() };
};

export const DEMO_CODE = "424242";

type Result = { error: unknown };
const ok: Result = { error: null };
const fail = (code: string, paramName?: string): Result => ({ error: { errors: [{ code, message: code, meta: paramName ? { paramName } : undefined }] } });

const demoSignInResource = {
  status: "needs_identifier",
  identifier: null as string | null,
  async password({ emailAddress, password }: { emailAddress: string; password: string }) {
    if (password === "wrong-password") return fail("form_password_incorrect", "password");
    demoSignInResource.identifier = emailAddress;
    demoSignInResource.status = emailAddress.startsWith("new-device") ? "needs_client_trust" : "complete";
    return ok;
  },
  async create({ identifier }: { identifier: string }) {
    if (identifier.startsWith("nobody")) return fail("form_identifier_not_found", "identifier");
    demoSignInResource.identifier = identifier;
    demoSignInResource.status = "needs_first_factor";
    return ok;
  },
  mfa: {
    sendEmailCode: async () => ok,
    async verifyEmailCode({ code }: { code: string }) {
      if (code !== DEMO_CODE) return fail("form_code_incorrect", "code");
      demoSignInResource.status = "complete";
      return ok;
    },
  },
  resetPasswordEmailCode: {
    sendCode: async () => ok,
    async verifyCode({ code }: { code: string }) {
      if (code !== DEMO_CODE) return fail("form_code_incorrect", "code");
      demoSignInResource.status = "needs_new_password";
      return ok;
    },
    async submitPassword() {
      demoSignInResource.status = "complete";
      return ok;
    },
  },
  sso: async () => ok,
  async finalize() {
    signIn();
    return ok;
  },
  async reset() {
    demoSignInResource.status = "needs_identifier";
    return ok;
  },
};

const demoSignUpResource = {
  status: "missing_requirements",
  async password({ emailAddress }: { emailAddress: string }) {
    if (emailAddress.startsWith("taken")) return fail("form_identifier_exists", "email_address");
    demoSignUpResource.status = "missing_requirements";
    return ok;
  },
  verifications: {
    sendEmailCode: async () => ok,
    async verifyEmailCode({ code }: { code: string }) {
      if (code !== DEMO_CODE) return fail("form_code_incorrect", "code");
      demoSignUpResource.status = "complete";
      return ok;
    },
  },
  async finalize() {
    signIn();
    return ok;
  },
};

export const useClerk = () => ({ loaded: true, signOut: async () => signOut(), handleRedirectCallback: async () => signIn() });

export const useSignIn = () => ({ signIn: demoSignInResource, errors: { fields: {}, raw: null, global: null }, fetchStatus: "idle" });

export const useSignUp = () => ({ signUp: demoSignUpResource, errors: { fields: {}, raw: null, global: null }, fetchStatus: "idle" });

export const useSSO = () => ({
  startSSOFlow: async () => {
    signIn();
    return { createdSessionId: "demo-session", authSessionResult: null };
  },
});
