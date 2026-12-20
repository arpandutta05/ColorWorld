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
export const shades: Shade[] = [...data, ...demo];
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
];
export const labels = [
  "Home|Colour Catalogue|Colour Visualizer|Colour Combinations|Paint Products|My Projects|About Us|Contact Us|Privacy Policy|Terms of Use|Trademark Disclaimer|Try Colour Visualizer|Imagine Your Walls.|Discover Your Colours.|Featured shades|Explore shades|Search shades|Upload photo|Capture photo|Save project",
  "হোম|রঙের তালিকা|রং দেখুন|রঙের সমন্বয়|পণ্য|আমার প্রকল্প|আমাদের সম্পর্কে|যোগাযোগ|গোপনীয়তা|শর্তাবলী|ট্রেডমার্ক|দেয়ালে রং দেখুন|আপনার দেয়াল।|আপনার রং।|নির্বাচিত রং|রং দেখুন|রং খুঁজুন|ছবি দিন|ছবি তুলুন|সংরক্ষণ",
  "होम|रंग सूची|रंग देखें|रंग संयोजन|उत्पाद|मेरे प्रोजेक्ट|हमारे बारे में|संपर्क|गोपनीयता|शर्तें|ट्रेडमार्क|दीवार पर रंग देखें|आपकी दीवारें।|आपके रंग।|चुनिंदा रंग|रंग खोजें|रंग ढूंढें|फोटो अपलोड|फोटो लें|सहेजें",
].map((s) => s.split("|"));
export function useWords() {
  return labels[useStore((s) => s.lang)];
}
