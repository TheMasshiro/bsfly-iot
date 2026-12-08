import { createElement, type ReactNode } from "react";
import { Show } from "@clerk/expo";

export {
  ClerkProvider,
  Show,
  useAuth,
  useClerk,
  useSignIn,
  useUser,
} from "@clerk/expo";

export const SignedIn = ({ children }: { children: ReactNode }) =>
  createElement(Show, { when: "signed-in" }, children);

export const SignedOut = ({ children }: { children: ReactNode }) =>
  createElement(Show, { when: "signed-out" }, children);
