import bengali from "./guide-bn";
import hindi from "./guide-hi";
import { sections } from "./guide";
import { updateSearch } from "./search";
import { lazy, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import PortfolioLink from "./PortfolioLink.jsx";
import { BrowserRouter, Link, useLocation } from "react-router-dom";
import { roomImage } from "./images";
import {
  ArrowRight,
  PaintRoller,
  Menu,
  Moon,
  Sun,
  ChevronsLeftRight,
  Globe,
  ChevronDown,
  X,
} from "lucide-react";
import { paths, useWords, useStore, demo } from "./store";
import { Catalogue, useApply } from "./Catalogue";
import Projects from "./projects";
import { Combos, Contact, Products, Calculator, Info } from "./pages";
import "@fontsource-variable/dm-sans";
import "@fontsource/dm-serif-display/latin-400.css";
import "./style.css";
const Editor = import.meta.env.SSR
  ? EditorLoading
  : lazy(() => import("./Editor"));
function EditorLoading() {
  return (
    <div className="editor-loading">
      <img src={roomImage} alt="" />
      <span>Preparing workspace...</span>
    </div>
  );
}
function Home() {
  const t = useWords(),
    [pos, U] = useState(40),
    apply = useApply(),
    lang = useStore((s) => s.lang);
  return (
    <>
      <section className="hero">
        <div>
          <div className="eyebrow">
            <span /> Dutta Colour World
          </div>
          <h1>
            {t[12]}
            <br />
            <em>{t[13]}</em>
          </h1>
          <p>
            {
              [
                "Explore beautiful shades and preview them on your own walls before you pick up a paintbrush.",
                "তুলি ধরার আগে আপনার দেয়ালে রং দেখে নিন।",
                "पेंट करने से पहले अपनी दीवारों पर रंग आज़माएँ।",
              ][lang]
            }
          </p>
          <div className="row">
            <button className="primary" onClick={() => apply([demo[1]])}>
              <PaintRoller />
              {t[11]}
            </button>
            <Link className="btn" to="/catalogue">
              {t[15]} <ArrowRight />
            </Link>
          </div>
        </div>
        <div className="scene">
          <img fetchPriority="high" alt="Olive living room" src={roomImage} />
          <img
            className="before"
            style={{ clipPath: "inset(0 " + (100 - pos) + "% 0 0)" }}
            src={roomImage}
            alt=""
          />
          <b>Before</b>
          <b>After</b>
          <div className="divider" style={{ left: pos + "%" }}>
            <ChevronsLeftRight />
          </div>
          <input
            aria-label="Before and after"
            type="range"
            min="5"
            max="95"
            value={pos}
            onChange={(e) => U(+e.target.value)}
          />
        </div>
      </section>
      <div className="heading">
        <h2>{t[14]}</h2>
        <Link to="/catalogue">
          {t[1]} <ArrowRight />
        </Link>
      </div>
      <Catalogue featured />
      <h2>{t[3]}</h2>
      <Combos short />
      <h2>{t[4]}</h2>
      <Link to="/products">
        Explore interior & exterior paints from Berger Paints India →
      </Link>
      <h2>{t[7]}</h2>
      <Contact />
    </>
  );
}
const guides = [
  {
    title: "User Guide",
    more: "More",
    portfolio: "Portfolio",
    steps: [
      "Choose a shade in Colour Catalogue or explore Colour Combinations.",
      "Open Colour Visualizer and upload or take a photo. Select a shade and tap the wall to preview it.",
      "Save your work and reopen it from My Projects on the same device and browser.",
      "To open Arpan Dutta’s portfolio, hover over AD in the bottom-left corner of the screen or focus it with Tab. Click AD or press Enter to open it in a new tab. On a phone, tap AD once.",
    ],
  },
  {
    title: "ব্যবহার নির্দেশিকা",
    more: "আরও",
    portfolio: "পোর্টফোলিও",
    steps: [
      "রঙের তালিকা থেকে একটি রং বেছে নিন অথবা রঙের সমন্বয় দেখুন।",
      "‘রং দেখুন’ খুলে একটি ছবি আপলোড করুন বা ছবি তুলুন। রং বেছে নিয়ে ছবির দেয়ালে ট্যাপ করে দেখুন কেমন লাগবে।",
      "কাজটি সংরক্ষণ করুন। পরে একই ডিভাইস ও ব্রাউজারে ‘আমার প্রকল্প’ থেকে আবার খুলুন।",
      "অর্পণ দত্তের পোর্টফোলিও দেখতে স্ক্রিনের নিচে বাঁ কোণে AD-এর ওপর মাউস রাখুন বা Tab চেপে AD নির্বাচন করুন। নতুন ট্যাবে খুলতে AD-তে ক্লিক করুন বা Enter চাপুন। ফোনে AD-তে একবার ট্যাপ করুন।",
    ],
  },
  {
    title: "उपयोगकर्ता मार्गदर्शिका",
    more: "और देखें",
    portfolio: "पोर्टफोलियो",
    steps: [
      "रंग सूची से कोई रंग चुनें या रंग संयोजन देखें।",
      "‘रंग देखें’ खोलकर फ़ोटो अपलोड करें या नई फ़ोटो लें। रंग चुनें और फ़ोटो में दीवार पर टैप करके देखें कि रंग कैसा लगेगा।",
      "अपना काम सहेजें। बाद में उसी डिवाइस और ब्राउज़र में ‘मेरे प्रोजेक्ट’ से इसे फिर खोलें।",
      "अर्पण दत्ता का पोर्टफोलियो देखने के लिए स्क्रीन के नीचे बाएँ कोने में AD पर माउस ले जाएँ या Tab दबाकर AD चुनें। नए टैब में खोलने के लिए AD पर क्लिक करें या Enter दबाएँ। फ़ोन पर AD को एक बार टैप करें।",
    ],
  },
];
export function App() {
  const loc = useLocation(),
    page = Math.max(0, paths.indexOf(loc.pathname.slice(1))),
    t = useWords(),
    { lang, toast } = useStore(),
    guide = guides[lang],
    translations = [null, bengali, hindi][lang],
    guideIndex = paths.indexOf("user-guide"),
    calculatorIndex = paths.indexOf("paint-calculator"),
    titles = [
      ...t.slice(0, guideIndex),
      guide.title,
      ["Paint Calculator", "রঙের ক্যালকুলেটর", "पेंट कैलकुलेटर"][lang],
    ],
    title = titles[page],
    [menu, M] = useState(false),
    [dark, D] = useState(!import.meta.env.SSR && localStorage.dark === "true");
  useEffect(() => {
    updateSearch(loc.pathname.slice(1));
    document.documentElement.lang = ["en", "bn", "hi"][lang];
    window.scrollTo(0, 0);
    M(false);
  }, [page, title, lang, loc.pathname]);
  useEffect(() => {
    document.body.classList.toggle("dark", dark);
    localStorage.dark = dark;
  }, [dark]);
  const link = (i) => (
    <Link className={page === i ? "active" : ""} key={i} to={"/" + paths[i]}>
      {titles[i]}
    </Link>
  );
  return (
    <>
      <PortfolioLink compact label={guide.portfolio} />
      <header>
        <div className="wrap">
          <Link to="/" className="brand">
            <img src="/logo.svg" alt="" />
            Dutta Colour World
          </Link>
          <nav>
            {[0, 1, 3, calculatorIndex, 5].map(link)}
            <button onClick={() => M(!menu)}>
              {guide.more} <ChevronDown />
            </button>
          </nav>
          <div className="controls">
            <label className="language">
              <Globe />
              <select
                aria-label="Language"
                value={lang}
                onChange={(e) => {
                  localStorage.lang = e.target.value;
                  useStore.setState({ lang: +e.target.value });
                }}
              >
                {["EN", "বাংলা", "हिंदी"].map((x, i) => (
                  <option value={i} key={i}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
            <button aria-label="Theme" onClick={() => D(!dark)}>
              {dark ? <Sun /> : <Moon />}
            </button>
            <Link className="primary" to="/visualizer">
              <PaintRoller />
              {t[11]}
            </Link>
            <button aria-label="Menu" className="hamb" onClick={() => M(!menu)}>
              {menu ? <X /> : <Menu />}
            </button>
          </div>
          {menu && (
            <aside onClick={() => M(false)}>
              {link(guideIndex)}
              {[0, 1, 2, 3, calculatorIndex, 4, 5, 6, 7].map(link)}
            </aside>
          )}
        </div>
      </header>
      <main className="wrap">
        <Suspense fallback={<EditorLoading />}>
          {page !== 0 && <h1>{title}</h1>}
          {page === calculatorIndex ? (
            <Calculator />
          ) : page === guideIndex ? (
            <article className="guide">
              <ol>
                {guide.steps.slice(0, -1).map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <div className="guide-topics">
                <h2>
                  {
                    [
                      "Step-by-step instructions",
                      "ধাপে ধাপে নির্দেশনা",
                      "चरण-दर-चरण निर्देश",
                    ][lang]
                  }
                </h2>
                <p>
                  {
                    [
                      "Open a topic for instructions. Save your project before leaving the visualizer.",
                      "নির্দেশনা পড়তে একটি বিষয় খুলুন। রং দেখার পাতা ছাড়ার আগে প্রকল্পটি সংরক্ষণ করুন।",
                      "निर्देश पढ़ने के लिए कोई विषय खोलें। विज़ुअलाइज़र छोड़ने से पहले अपना प्रोजेक्ट सहेज लें।",
                    ][lang]
                  }
                </p>
                {sections.map(([title, path, ...text], i) => {
                  const [heading, ...steps] = translations?.[i] ?? [
                    title,
                    ...text,
                  ];
                  const name = titles[paths.indexOf(path)];
                  return (
                    <details key={heading} open={i === 0}>
                      <summary>{heading}</summary>
                      {steps.map((step) => (
                        <p key={step}>{step}</p>
                      ))}
                      <Link to={"/" + path}>
                        {
                          [
                            "Open " + name,
                            "‘" + name + "’ খুলুন",
                            "‘" + name + "’ खोलें",
                          ][lang]
                        }
                      </Link>
                    </details>
                  );
                })}
              </div>
              <ul>
                <li>{guide.steps.at(-1)}</li>
              </ul>
              <PortfolioLink label={guide.portfolio} />
            </article>
          ) : (
            [
              <Home />,
              <Catalogue />,
              <Editor />,
              <Combos />,
              <Products />,
              <Projects />,
              <Info page={6} />,
              <Contact />,
            ][page] || <Info page={page} />
          )}
        </Suspense>
      </main>
      <footer>
        <div className="wrap">
          <div className="row">{paths.slice(2).map((_, i) => link(i + 2))}</div>
          © {new Date().getFullYear()} Dutta Colour World. All rights reserved.
          · Proprietor: Achinta Dutta
          <br />
          Designed & Developed by{" "}
          <a
            href="https://arpandutta.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
          >
            Arpan Dutta
          </a>
        </div>
      </footer>
      {toast && <output>{toast}</output>}
    </>
  );
}
if (!import.meta.env.SSR) {
  createRoot(document.getElementById("root")).render(
    <BrowserRouter>
      <App />
    </BrowserRouter>,
  );
  if (import.meta.env.PROD) navigator.serviceWorker?.register("/sw.js");
}
