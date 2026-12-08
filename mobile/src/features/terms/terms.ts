import { useState } from "react";
import { STORAGE_KEYS } from "@/config/storage";
import { storage } from "@/platform/storage";

export const TERMS_VERSION = "2026-12-08";
export const TERMS_UPDATED = "December 8, 2026";

export type TermsSection = [string, string | string[]];

export const TERMS_SECTIONS: TermsSection[] = [
  ["1. Agreement to Terms", "These Terms and Conditions govern your use of the Black Soldier Fly IoT app (BSFLY) on Android and on the web, together with the controllers and server it connects to. By signing in or using the App, you agree to be bound by these Terms."],
  ["2. Purpose and Academic Use", "The App was developed as part of an academic capstone project. It is provided for demonstration, evaluation, and research purposes only and is not intended for commercial or mission-critical use."],
  ["3. Eligibility", "The App is intended for users aged 18 years and above. By using the App, you confirm that you meet this requirement."],
  ["4. Accounts and Devices", "You sign in through Clerk, our sign-in provider. Keep your account and any device API keys private. The owner of a device decides who can join it with a join code and can remove members or hand over ownership at any time."],
  ["5. Controlling Equipment", ["The App can switch real equipment: fans, heater, humidifier, water pump and grow light.", "In Automatic mode the controller switches them for you. In Manual mode you do.", "Commands and readings can be delayed or lost when the controller or your connection is offline.", "Check the wiring, power and drawers in person. Do not rely on the App alone to keep larvae, people or equipment safe."]],
  ["6. Data We Collect", ["To run the App, the project server stores:", "Your account details from Clerk, such as your name and email address", "The devices you add, their MAC address, members and join codes", "Sensor readings (temperature, humidity, substrate moisture, ammonia) and switch history from your devices", "This data is used only to run the App and for academic evaluation. It is not sold or shared for advertising."]],
  ["7. Cookies and Local Storage", ["On the web, sign-in uses cookies set by Clerk to keep you signed in. On Android, the sign-in token is kept in the phone’s secure storage.", "The App also saves a few things on your device: that you agreed to these Terms, so you are not asked every time; your light or dark theme; the device you last opened; and recent readings, so the App still shows data offline.", "The App does not use advertising or tracking cookies.", "Clearing your browser data or the App’s storage removes these, and you will be asked to agree to the Terms again."]],
  ["8. Notifications", "If you allow notifications, the App alerts you when a reading leaves its range. You can turn them off at any time in your phone or browser settings."],
  ["9. Prohibited Use", ["You agree not to:", "Use the App for unlawful purposes", "Attempt to disrupt or compromise system security", "Use the App in any manner that could cause harm to people, property, or data"]],
  ["10. License", "The App’s source code is licensed under the MIT License. Users are permitted to use, copy, modify, and distribute the software in accordance with the terms of the MIT License. A copy of the license is provided with the App’s source code."],
  ["11. Intellectual Property and Authorship", "All original content, system design, and documentation associated with the App were created by the author as part of an academic requirement. Third-party libraries or tools remain the property of their respective owners and are used under their applicable licenses."],
  ["12. Limitations of Use", "The App is provided for educational and experimental purposes only. The author makes no guarantees regarding accuracy, reliability, or availability. The App must not be relied upon for professional, safety-critical, or real-world operational decisions."],
  ["13. Warranty Disclaimer", "THE APP IS PROVIDED “AS IS,” WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY OR FITNESS FOR A PARTICULAR PURPOSE."],
  ["14. Limitation of Liability", "To the maximum extent permitted by law, the author shall not be liable for any direct or indirect damages arising from the use or inability to use the App."],
  ["15. Termination", "Access to the App may be suspended or terminated if these Terms are violated or if continued use is deemed inappropriate for academic purposes."],
  ["16. Changes to Terms", "These Terms may be updated as part of academic revisions or improvements to the project. When they change, the date at the top changes and the App asks you to agree again before you sign in."],
  ["17. Contact", "For academic or project-related inquiries, contact: johnc.vicente1@gmail.com"],
];

export type Acceptance = { version: string; at: number };

const stamp = () => Date.now();

export function readAcceptance(): Acceptance | null {
  const raw = storage.getItem(STORAGE_KEYS.TERMS);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<Acceptance>;
    return typeof parsed.version === "string" && typeof parsed.at === "number" ? { version: parsed.version, at: parsed.at } : null;
  } catch {
    return null;
  }
}

export function useTermsAcceptance() {
  const [record, setRecord] = useState(readAcceptance);
  const accept = () => {
    const next = { version: TERMS_VERSION, at: stamp() };
    storage.setItem(STORAGE_KEYS.TERMS, JSON.stringify(next));
    setRecord(next);
  };
  return {
    accepted: record?.version === TERMS_VERSION,
    outdated: record !== null && record.version !== TERMS_VERSION,
    acceptedAt: record?.at ?? null,
    accept,
  };
}
