import fs from "node:fs";
import papa from "papaparse";
const file = process.argv[2],
  raw = fs.readFileSync(file, "utf8");
const rows = file.endsWith(".json")
  ? JSON.parse(raw)
  : papa.parse(raw, { header: true, skipEmptyLines: true }).data;
const codes = new Set();
if (!Array.isArray(rows) || !rows.length) throw Error("Empty catalogue");
const data = rows.map(({ shadeName, shadeCode, family, hex, sourceUrl }) => {
  if (
    ![shadeName, shadeCode, family, hex, sourceUrl].every(
      (x) => typeof x === "string" && x.trim(),
    ) ||
    codes.has(shadeCode) ||
    !/^#[a-f0-9]{6}$/i.test(hex) ||
    !/^https:\/\/(www\.)?bergerpaints\.com\//.test(sourceUrl)
  )
    throw Error("Invalid or duplicate row " + shadeCode);
  codes.add(shadeCode);
  return { shadeName, shadeCode, family, hex, sourceUrl };
});
fs.writeFileSync("src/data.json", JSON.stringify(data, null, 2));
