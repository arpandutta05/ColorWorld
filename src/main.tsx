import { lazy, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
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
import { Combos, Contact, Products, Info } from "./pages";
import "@fontsource-variable/dm-sans";
import "@fontsource/dm-serif-display/latin-400.css";
import "./style.css";
const Editor = lazy(() => import("./Editor"));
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
          <img alt="Olive living room" src="/room.png" />
          <img
            className="before"
            style={{ clipPath: "inset(0 " + (100 - pos) + "% 0 0)" }}
            src="/room.png"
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
function App() {
  const loc = useLocation(),
    page = Math.max(0, paths.indexOf(loc.pathname.slice(1))),
    t = useWords(),
    { lang, toast } = useStore(),
    [menu, M] = useState(false),
    [dark, D] = useState(localStorage.dark === "true");
  useEffect(() => {
    document.title = t[page] + " | Dutta Colour World";
    document
      .querySelector('meta[property="og:title"]')
      ?.setAttribute("content", document.title);
    document.documentElement.lang = ["en", "bn", "hi"][lang];
    window.scrollTo(0, 0);
    M(false);
  }, [page, t, lang]);
  useEffect(() => {
    document.body.classList.toggle("dark", dark);
    localStorage.dark = dark;
  }, [dark]);
  const link = (i: number) => (
    <Link className={page === i ? "active" : ""} key={i} to={"/" + paths[i]}>
      {t[i]}
    </Link>
  );
  return (
    <>
      <header>
        <div className="wrap">
          <Link to="/" className="brand">
            <img src="/logo.svg" alt="" />
            Dutta Colour World
          </Link>
          <nav>
            {[0, 1, 3, 4, 5].map(link)}
            <button onClick={() => M(!menu)}>
              More <ChevronDown />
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
            <motion.aside
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => M(false)}
            >
              {paths.slice(0, 8).map((_, i) => link(i))}
            </motion.aside>
          )}
        </div>
      </header>
      <main className="wrap">
        <Suspense fallback={<div className="animate-pulse">Loading…</div>}>
          {page !== 0 && <h1>{t[page]}</h1>}
          {[
            <Home />,
            <Catalogue />,
            <Editor />,
            <Combos />,
            <Products />,
            <Projects />,
            <Info page={6} />,
            <Contact />,
          ][page] || <Info page={page} />}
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
            href="https://arpandutta.me"
            target="_blank"
            rel="noopener noreferrer"
          >
            Arpan Dutta
          </a>{" "}
          · <a href="https://github.com/arpandutta05">GitHub</a>
        </div>
      </footer>
      {toast && <output>{toast}</output>}
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
if (import.meta.env.PROD) navigator.serviceWorker?.register("/sw.js");
