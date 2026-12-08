import { readFileSync } from "fs";
import { resolve } from "path";
import { tokens } from "../tokens";

const css = readFileSync(
  resolve(__dirname, "../../../../app/src/theme/variables.css"),
  "utf8",
);

function declarations(selector: RegExp): Record<string, string> {
  const block = css.match(selector)?.[1] ?? "";
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/--bs-([a-z0-9-]+):\s*([^;]+);/g)) {
    out[m[1]] = m[2].trim();
  }
  return out;
}

const light = declarations(/:root \{([^}]*)\}/);
const dark = declarations(/:root\.ion-palette-dark \{([^}]*)\}/);
const kebab = (key: string) =>
  key.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase()).replace(/([a-z])(\d)/g, "$1-$2");

describe("tokens match app/src/theme/variables.css", () => {
  const keys = Object.keys(tokens.light) as (keyof typeof tokens.light)[];

  test("light palette equals :root values", () => {
    expect(keys).toHaveLength(26);
    for (const key of keys) {
      expect([key, light[kebab(key)]]).toEqual([key, tokens.light[key]]);
    }
  });

  test("dark palette equals :root.ion-palette-dark values", () => {
    for (const key of keys) {
      expect([key, dark[kebab(key)]]).toEqual([key, tokens.dark[key]]);
    }
  });

  test("overlay shadow per mode equals the CSS variable", () => {
    expect(tokens.overlayShadow.light).toBe(light["overlay-shadow"]);
    expect(tokens.overlayShadow.dark).toBe(dark["overlay-shadow"]);
  });
});
