import { readFileSync, writeFileSync } from "node:fs";
import { metadata, pages, origin } from "./src/search.js";
import { sections } from "./src/guide.js";
const template = readFileSync("dist/index.html", "utf8");
const esc = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const links = Object.keys(pages).filter((path) => path !== "projects");
const nav = links
  .map(
    (path) =>
      '<a href="/' + path + '">' + esc(path ? pages[path][0] : "Home") + "</a>",
  )
  .join(" · ");
const guide = sections
  .map(
    ([title, path, ...steps]) =>
      '<section><h2><a href="/' +
      path +
      '">' +
      esc(title) +
      "</a></h2>" +
      steps.map((text) => "<p>" + esc(text) + "</p>").join("") +
      "</section>",
  )
  .join("");
for (const path of Object.keys(pages)) {
  const { title, description, url, robots } = metadata(path);
  const content =
    '<main class="wrap"><h1>' +
    esc(pages[path][0]) +
    "</h1><p>" +
    esc(description) +
    "</p>" +
    (path === "user-guide" ? guide : "") +
    "<div>" +
    nav +
    "</div></main>";
  const html = template
    .replace(/<title>.*?<\/title>/, "<title>" + esc(title) + "</title>")
    .replace(/(<link rel="canonical" href=")[^"]*/, "$1" + url)
    .replace(
      /(<meta (?:name|property)="(description|robots|og:title|og:description|og:url)" content=")[^"]*/g,
      (_, prefix, key) =>
        prefix +
        esc(
          {
            description,
            robots,
            "og:title": title,
            "og:description": description,
            "og:url": url,
          }[key],
        ),
    )
    .replace('<div id="root"></div>', '<div id="root">' + content + "</div>");
  writeFileSync("dist/" + (path || "index") + ".html", html);
}
writeFileSync(
  "dist/sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    links
      .map((p) => "<url><loc>" + origin + "/" + p + "</loc></url>")
      .join("") +
    "</urlset>",
);
