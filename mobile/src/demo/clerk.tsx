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

export const useClerk = () => ({ loaded: true, signOut: async () => signOut() });

export const useSignIn = () => ({
  isLoaded: true,
  signIn: {
    create: async () => {
      signIn();
      return { status: "complete", createdSessionId: "demo-session" };
    },
  },
  setActive: async () => undefined,
});
