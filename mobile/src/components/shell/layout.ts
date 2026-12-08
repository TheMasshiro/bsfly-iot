export type ShellMode = "phone" | "rail" | "sidebar";

export const shellMode = (width: number): ShellMode => (width >= 1200 ? "sidebar" : width >= 768 ? "rail" : "phone");
