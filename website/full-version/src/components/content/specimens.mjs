// Regenerate the small, client-safe specimen subset after a Locale export.
// Run with node src/components/content/specimens.mjs.
import { readFileSync, writeFileSync } from "node:fs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf-8");
const keys = Array.from(new Set(read("index.tsx").match(/t\/\d{3,4}/g))).sort();
const subset = {};
for (const locale of ["fr", "en"]) {
  const messages = JSON.parse(read("../../i18n/generated/" + locale + ".json"));
  subset[locale] = Object.fromEntries(keys.map(key => {
    if (!messages[key]) throw new Error(locale + " missing " + key);
    return [key, messages[key]];
  }));
}
writeFileSync(new URL("specimens.json", import.meta.url), JSON.stringify(subset, null, 2) + "\n");
