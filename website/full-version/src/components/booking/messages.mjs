// Regenerate the catalogue subset after exporting Locale with node src/components/booking/messages.mjs.
import {readFileSync, writeFileSync} from "node:fs";
const file = path => new URL(path, import.meta.url);
const read = path => readFileSync(file(path),"utf8");
const source = ["Calendar.tsx", "Patterns.tsx", "index.tsx"].map(read).join("\n");
const keys = [...new Set(source.match(/t\/\d{3,4}/g))].sort();
const result = {};
for (const locale of ["fr","en"]) {
  const all = JSON.parse(read("../../i18n/generated/" + locale + ".json"));
  result[locale] = Object.fromEntries(keys.map(key => {
    if (!all[key]) throw new Error("Missing " + key + " for " + locale);
    return [key,all[key]];
  }));
}
writeFileSync(file("messages.json"),JSON.stringify(result,null,2)+"\n");
