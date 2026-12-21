export const origin = "https://duttacolourworld.vercel.app";
export const pages = {
  "": [
    "Wall Colour Visualizer, Paint Shades & Calculator",
    "Try wall colours on a room photo, compare shade combinations and estimate paint and primer in litres with Dutta Colour World.",
  ],
  catalogue: [
    "Wall Paint Colour Catalogue",
    "Search paint shades by name, family, code or HEX. Save favourites and preview colours on your walls.",
  ],
  visualizer: [
    "Wall Colour Visualizer for Your Room Photo",
    "Upload a room photo to try wall paint colours. Trace feature walls, protect furniture and compare before and after views.",
  ],
  combinations: [
    "Paint Colour Combinations for Rooms",
    "Explore coordinated shades for walls and accents, then preview a colour combination in your own room.",
  ],
  products: [
    "Interior and Exterior Paint Products",
    "Explore Berger Paints India product links for interior walls, exterior finishes, primers, wood and metal coatings.",
  ],
  projects: ["My Projects", "Reopen room designs saved in this browser."],
  about: [
    "About Our Paint Store",
    "Meet Achinta Dutta and learn how Dutta Colour World helps you compare wall colours and physical shade cards.",
  ],
  contact: [
    "Contact Dutta Colour World",
    "Prepare an enquiry about wall paint, shade choices and paint products.",
  ],
  privacy: [
    "Privacy Policy",
    "Learn where photos, saved projects and preferences are stored and how sharing works.",
  ],
  terms: [
    "Terms of Use",
    "Read the terms for using room photos, digital paint previews and coverage estimates.",
  ],
  trademark: [
    "Trademark Disclaimer",
    "Learn about brand references and the limits of digital shade matching.",
  ],
  "user-guide": [
    "How to Preview Wall Paint and Calculate Coverage",
    "Follow step-by-step instructions for selecting walls, correcting a mask, painting polygons, saving designs and estimating paint in litres.",
  ],
  "paint-calculator": [
    "Paint Calculator for Walls and Ceilings",
    "Calculate paint and primer in litres from room dimensions in feet. Deduct doors and windows, include ceilings and estimate paint cost.",
  ],
};
export function metadata(path) {
  const known = Object.hasOwn(pages, path);
  const [heading, description] = known
    ? pages[path]
    : ["Page unavailable", "Explore Dutta Colour World."];
  return {
    title: heading.includes("Dutta Colour World")
      ? heading
      : heading + " | Dutta Colour World",
    description,
    url: origin + "/" + path,
    robots: known && path !== "projects" ? "index,follow" : "noindex,follow",
  };
}
export function updateSearch(path) {
  const { title, description, url, robots } = metadata(path);
  document.title = title;
  document.querySelector('link[rel="canonical"]').href = url;
  for (const [selector, value] of [
    ['name="description"', description],
    ['name="robots"', robots],
    ['property="og:title"', title],
    ['property="og:description"', description],
    ['property="og:url"', url],
  ]) {
    document.querySelector("meta[" + selector + "]").content = value;
  }
}
