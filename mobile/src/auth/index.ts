import { createElement, type ReactNode } from "react";
import { Show } from "@clerk/expo";

export {
  ClerkProvider,
  Show,
  useAuth,
  useClerk,
  useSignIn,
  useSignUp,
  useUser,
} from "@clerk/expo";
export { useSSO } from "@clerk/expo/experimental";

export const SignedIn = ({ children }: { children: ReactNode }) =>
  createElement(Show, { when: "signed-in" }, children);

export const SignedOut = ({ children }: { children: ReactNode }) =>
  createElement(Show, { when: "signed-out" }, children);
