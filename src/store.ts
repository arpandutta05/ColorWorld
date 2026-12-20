import { create } from "zustand";
import data from "./data.json";
export type Shade = {
  shadeName: string;
  shadeCode: string;
  family: string;
  hex: string;
  sourceUrl: string;
};
export const base = [
  "Olive Grove",
  "Clay Pot",
  "Coastal Mist",
  "Warm Linen",
  "Dusty Rose",
  "Lavender Fog",
  "Honey Drop",
  "Chilli Red",
  "Pearl",
  "Espresso",
  "Pebble",
  "Ink",
  "Driftwood",
  "Apricot",
];
const families = [
  "Green",
  "Orange",
  "Blue",
  "Beige and Cream",
  "Pink",
  "Purple and Violet",
  "Yellow",
  "Red",
  "White and Off-White",
  "Brown",
  "Grey",
  "Black",
  "Neutral",
  "Pastel",
];
export const rgb = (h: string) =>
  h
    .slice(1)
    .match(/../g)!
    .map((x) => parseInt(x, 16));
export const light = (s: Shade) =>
  rgb(s.hex).reduce((a, b, i) => a + b * [0.299, 0.587, 0.114][i], 0);
export const demo = [0, 0.38, -0.32, 0.65, -0.55].flatMap((t, j) =>
  "888e66 d68160 84aabd ebd7b6 dca3a0 a698bd efb748 b6443c f8f6ef 83543c 929598 272d32 b5aa99 f9cdb1"
    .split(" ")
    .map((h, i) => ({
      shadeName: base[i] + ["", " Light", " Deep", " Mist", " Night"][j],
      shadeCode: "",
      family: families[i],
      sourceUrl: "",
      hex:
        "#" +
        rgb("#" + h)
          .map((x) =>
            Math.round(x * (1 - Math.abs(t)) + 255 * Math.max(t, 0))
              .toString(16)
              .padStart(2, "0"),
          )
          .join(""),
    })),
);
// Independent digital examples. Keep the original demo indexes stable for palettes.
export const groups = [
  [
    "Mint:78c6a3",
    "Forest:23704a",
    "Sage:94ac87",
    "Emerald:009766",
    "Lime:98be43",
  ],
  [
    "Tangerine:f87923",
    "Copper:ba612e",
    "Peach:f7aa7b",
    "Papaya:f39247",
    "Amber Glow:eb8d18",
  ],
  ["Sky:70bcee", "Navy:20376b", "Cobalt:2751b6", "Teal:168a96", "Azure:168dde"],
  [
    "Sand:d4b995",
    "Vanilla:f3e2b4",
    "Oat:bda589",
    "Almond:e1c9ac",
    "Biscuit:c9a677",
  ],
  [
    "Blush:edacbc",
    "Fuchsia:d03286",
    "Petal:ffbed4",
    "Berry:b74779",
    "Rosewater:e689a0",
  ],
  [
    "Lilac:c1a2dd",
    "Plum:773765",
    "Orchid:b05cc5",
    "Iris:7660ba",
    "Amethyst:9050ac",
  ],
  [
    "Lemon:f5df51",
    "Mustard:c89c21",
    "Butter:ffe28b",
    "Sunflower:ffc91b",
    "Gold:e4b436",
  ],
  [
    "Scarlet:ed352c",
    "Crimson:bd1235",
    "Brick:a6382a",
    "Ruby:a11735",
    "Cherry:d41624",
  ],
  [
    "Snow:f7f9fc",
    "Ivory:fff9e7",
    "Porcelain:eff5f3",
    "Chalk:f4f1ea",
    "Cotton:fffefd",
  ],
  [
    "Mocha:885c48",
    "Cocoa:653f35",
    "Walnut:785134",
    "Chestnut:994932",
    "Caramel:b57c4a",
  ],
  [
    "Slate:687783",
    "Silver:b9c1c6",
    "Ash:979692",
    "Graphite:505558",
    "Smoke:a5a1a9",
  ],
  [
    "Onyx:141414",
    "Coal:252323",
    "Midnight:101727",
    "Obsidian:19141e",
    "Jet:101918",
  ],
  [
    "Stone:ada599",
    "Taupe:99887c",
    "Linen:dcd4c8",
    "Flax:cabeae",
    "Clay Dust:c0a99a",
  ],
  [
    "Seafoam:afe6d4",
    "Candy:fac5dd",
    "Cloud:b8dafa",
    "Sorbet:ffd8bc",
    "Wisteria:dfcff8",
  ],
];
const extras = groups.flatMap((row, i) =>
  row.flatMap((entry) => {
    const [name, h] = entry.split(":");
    const amount = i === 8 ? 0.035 : i === 11 ? 0.08 : 0.35;
    return [amount, 0, -amount].map((t) => ({
      shadeName: name + (t > 0 ? " Light" : t < 0 ? " Deep" : ""),
      family: families[i],
      shadeCode: "",
      sourceUrl: "",
      hex:
        "#" +
        rgb("#" + h)
          .map((x) =>
            Math.round(x + (t > 0 ? 255 - x : x) * t)
              .toString(16)
              .padStart(2, "0"),
          )
          .join(""),
    }));
  }),
);
export const shades: Shade[] = [...data, ...demo, ...extras];
const normalize = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[-\s]+/g, " ");
const aliases = [
  "greens সবুজ हरा हरी",
  "oranges কমলা नारंगी",
  "blues নীল नीला नीली",
  "beiges creams ক্রিম क्रीम",
  "pinks গোলাপি गुलाबी",
  "purples violets বেগুনি बैंगनी",
  "yellows হলুদ पीला पीली",
  "reds লাল लाल",
  "whites offwhite সাদা सफेद",
  "browns বাদামি भूरा",
  "gray grays greys ধূসর ग्रे",
  "blacks কালো काला",
  "neutrals",
  "pastels",
];
export function matches(s: Shade, query: string) {
  const q = normalize(query),
    family = normalize(s.family);
  const i = families.findIndex((f) => normalize(f) === family);
  const terms = normalize(
    [s.shadeName, s.shadeCode, s.hex, family, aliases[i]].join(" "),
  );
  return q
    .split(" ")
    .every(
      (term) =>
        terms.includes(term) ||
        (term === "dark" && light(s) < 110) ||
        (term === "light" && light(s) > 175),
    );
}
export const useStore = create(() => ({
  palette: [demo[0]] as Shade[],
  project: "",
  lang: Number(globalThis.localStorage?.lang || 0),
  toast: "",
}));
let timer: number;
export function notify(toast: string) {
  useStore.setState({ toast });
  clearTimeout(timer);
  timer = window.setTimeout(() => useStore.setState({ toast: "" }), 2800);
}
export const business = {
  phone: "",
  address: "",
  hours: "",
  email: "",
  whatsapp: "",
};
export const paths = [
  "",
  "catalogue",
  "visualizer",
  "combinations",
  "products",
  "projects",
  "about",
  "contact",
  "privacy",
  "terms",
  "trademark",
  "user-guide",
];
export const labels = [
  "Home|Colour Catalogue|Colour Visualizer|Colour Combinations|Paint Products|My Projects|About Us|Contact Us|Privacy Policy|Terms of Use|Trademark Disclaimer|Try Colour Visualizer|Imagine Your Walls.|Discover Your Colours.|Featured shades|Explore shades|Search shades|Upload photo|Capture photo|Save project",
  "হোম|রঙের তালিকা|রং দেখুন|রঙের সমন্বয়|পণ্য|আমার প্রকল্প|আমাদের সম্পর্কে|যোগাযোগ|গোপনীয়তা|শর্তাবলী|ট্রেডমার্ক|দেয়ালে রং দেখুন|আপনার দেয়াল।|আপনার রং।|নির্বাচিত রং|রং দেখুন|রং খুঁজুন|ছবি দিন|ছবি তুলুন|সংরক্ষণ",
  "होम|रंग सूची|रंग देखें|रंग संयोजन|उत्पाद|मेरे प्रोजेक्ट|हमारे बारे में|संपर्क|गोपनीयता|शर्तें|ट्रेडमार्क|दीवार पर रंग देखें|आपकी दीवारें।|आपके रंग।|चुनिंदा रंग|रंग खोजें|रंग ढूंढें|फोटो अपलोड|फोटो लें|सहेजें",
].map((s) => s.split("|"));
export function useWords() {
  return labels[useStore((s) => s.lang)];
}
