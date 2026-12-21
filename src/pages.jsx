import { useState } from "react";
import { business, demo, light, useWords } from "./store";
import { useApply } from "./Catalogue";
import { download } from "./projects";
export function Combos({ short = false }) {
  const [room, R] = useState(0),
    [type, T] = useState(0),
    apply = useApply();
  const types = [
    "Monochromatic",
    "Complementary",
    "Analogous",
    "Triadic",
    "Neutral",
    "Accent wall",
    "Warm",
    "Cool",
  ];
  const sets = [
    [0, 14, 28],
    [2, 1, 3],
    [6, 1, 7],
    [2, 7, 6],
    [8, 10, 12],
    [3, 8, 7],
    [1, 6, 3],
    [2, 5, 0],
  ];
  return (
    <>
      {!short && (
        <div className="row">
          <select aria-label="Room" onChange={(e) => R(+e.target.value)}>
            {[
              "Living room",
              "Bedroom",
              "Kitchen",
              "Dining room",
              "Bathroom",
              "Office",
              "Children’s room",
              "Exterior house",
              "Ceiling",
            ].map((x, i) => (
              <option key={x} value={i}>
                {x}
              </option>
            ))}
          </select>
          <select aria-label="Harmony" onChange={(e) => T(+e.target.value)}>
            <option value="0">All styles</option>
            {types.map((x, i) => (
              <option key={x} value={i + 1}>
                {x}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="grid3">
        {sets.map((a, i) => {
          if ((short && ![1, 4, 7].includes(i)) || (type && type !== i + 1))
            return null;
          const palette = a.map(
            (n, j) =>
              demo[
                i === 0
                  ? (room % 8) + n
                  : n +
                    14 *
                      ([0, 1, 0, 2, 1, 0, 3, 2, 3][room] === 2 && j === 0
                        ? 2
                        : [1, 4, 6, 8].includes(room)
                          ? room === 8
                            ? 3
                            : 1
                          : 0)
              ],
          );
          return (
            <article key={i}>
              <h3>{types[i]}</h3>
              <div className="flex overflow-hidden rounded-xl my-4">
                {palette.map((s) => (
                  <div
                    className="flex-1 p-3 pt-16 text-sm"
                    key={s.shadeName}
                    style={{
                      background: s.hex,
                      color: light(s) > 150 ? "#222" : "white",
                    }}
                  >
                    {s.shadeName}
                    <br />
                    {s.shadeCode || s.hex}
                  </div>
                ))}
              </div>
              <button onClick={() => apply(palette)}>Try palette →</button>
            </article>
          );
        })}
      </div>
      <small>
        Independent demo palettes · one colour per surface, in order.
      </small>
    </>
  );
}
export function Contact() {
  return (
    <article>
      <h3>Dutta Colour World · Achinta Dutta</h3>
      {Object.entries(business).map(
        ([k, v]) =>
          v && (
            <p key={k}>
              {k} · {v}
            </p>
          ),
      )}
      {business.address && (
        <a
          href={
            "https://maps.google.com/?q=" + encodeURIComponent(business.address)
          }
        >
          Map
        </a>
      )}
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          const msg = encodeURIComponent(
            Array.from(new FormData(e.currentTarget).values()).join("\n"),
          );
          if (business.email)
            location.href =
              "mailto:" + business.email + "?subject=Paint enquiry&body=" + msg;
          else if (business.whatsapp)
            window.open(
              "https://wa.me/" + business.whatsapp + "?text=" + msg,
              "_blank",
              "noopener",
            );
          else download("data:text/plain;charset=utf-8," + msg, "enquiry.txt");
        }}
      >
        <input name="name" placeholder="Your name" required maxLength={80} />
        <textarea
          name="message"
          placeholder="What are you planning to paint?"
          required
          maxLength={1500}
        />
        <button className="primary">
          {business.email
            ? "Open email"
            : business.whatsapp
              ? "Open WhatsApp"
              : "Download enquiry"}
        </button>
      </form>
      {!business.email && !business.whatsapp && (
        <small>
          Store contact details are pending. Save your enquiry to bring to the
          shop. Nothing is sent online.
        </small>
      )}
    </article>
  );
}
export function Products() {
  return (
    <div className="grid3">
      {[
        "Interior walls · Silk Luxury Emulsion",
        "Exterior walls · WeatherCoat",
        "Ceiling paints",
        "Primers",
        "Wall putty",
        "Enamel paints",
        "Waterproofing",
        "Wood coatings",
        "Metal coatings",
        "Textured finishes · Silk GlamArt",
      ].map((x, i) => (
        <a
          key={x}
          href={
            "https://www.bergerpaints.com/" +
            ([
              "products/interior-wall-coatings",
              "products/exterior-wall-coatings",
              "",
              "",
              "",
              "products/enamels",
              "waterproofing",
              "products/wood-finishes",
              "",
              "products/interior-wall-coatings",
            ][i] || "product-finder")
          }
        >
          <article>
            {x} ↗<br />
            <small>Check Berger Paints India</small>
          </article>
        </a>
      ))}
    </div>
  );
}
export function Calculator() {
  const defaults = [12, 10, 9, 1, 2, 2, 0, 0, 0];
  const [v, V] = useState(defaults),
    [ceiling, C] = useState(false);
  const [l, w, h, d, n, k, c, p, cost] = v,
    area = Math.max(
      0,
      2 * (l + w) * h - 21 * d - 12 * n + (ceiling ? l * w : 0),
    );
  const error =
    !l || !w || !h
      ? "Enter positive room dimensions."
      : ![d, n, k].every(Number.isInteger) || !k
        ? "Use whole numbers for doors, windows and coats. Enter at least one paint coat."
        : 21 * d + 12 * n > 2 * (l + w) * h
          ? "Door and window area exceeds the wall area. Check the dimensions and counts."
          : "";
  const summary =
    "Paintable area " +
    area.toFixed(1) +
    " ft²" +
    (c
      ? " · Paint " +
        ((area * k) / c).toFixed(2) +
        " L" +
        (cost ? " · ₹" + (((area * k) / c) * cost).toFixed(2) : "")
      : "") +
    (p ? " · Primer " + (area / p).toFixed(2) + " L" : "");
  return (
    <>
      <div className="heading">
        <h2>Room dimensions</h2>
        <button
          type="button"
          onClick={() => {
            V(defaults);
            C(false);
          }}
        >
          Reset calculator
        </button>
      </div>
      <article>
        <div className="grid3">
          {[
            "Length (ft)",
            "Width (ft)",
            "Height (ft)",
            "Doors",
            "Windows",
            "Paint coats",
            "1 litre of paint covers (sq ft)",
            "1 litre of primer covers (sq ft)",
            "Paint price per litre (₹, optional)",
          ].map((x, i) => (
            <label key={x}>
              {x}
              <input
                className="block w-full"
                type="number"
                placeholder={i === 6 || i === 7 ? "e.g. 100" : undefined}
                value={v[i] || ""}
                min={i === 5 ? 1 : 0}
                step={i >= 3 && i <= 5 ? 1 : "any"}
                onChange={(e) =>
                  V(
                    v.map((a, j) =>
                      j === i ? Math.max(0, +e.target.value) : a,
                    ),
                  )
                }
              />
            </label>
          ))}
        </div>
        <label>
          <input
            type="checkbox"
            checked={ceiling}
            onChange={() => C(!ceiling)}
          />{" "}
          Include ceiling
        </label>
        <p>
          Check the tin for single-coat coverage. If 1 litre covers 100 square
          feet, enter <strong>100</strong>. We count the coats for you.
        </p>
        <details>
          <summary>How we calculate</summary>
          <p>
            We subtract 21 sq ft per door and 12 sq ft per window. We multiply
            the remaining area by the number of paint coats, then divide by the
            area one litre covers. Primer uses one coat.
          </p>
        </details>
        <div className="estimate-actions">
          <b aria-live="polite">{error || summary}</b>
          <button
            disabled={!!error}
            className="disabled:opacity-50"
            onClick={() =>
              download(
                "data:text/plain;charset=utf-8," +
                  encodeURIComponent("Estimate · " + summary),
                "estimate.txt",
              )
            }
          >
            Download Estimate
          </button>
        </div>
      </article>
    </>
  );
}
export function Info({ page }) {
  const t = useWords();
  return (
    <article>
      <h3>{t[page]}</h3>
      <p>
        {page === 6
          ? "Achinta Dutta runs Dutta Colour World, a paint and colour retail store. Explore colour combinations, try paint on your own walls and bring your shortlist to the store to compare physical Berger Paints shade cards."
          : page === 8
            ? "Photos are processed in this browser. Saved projects live in IndexedDB until you delete them in My Projects or clear site data. Preferences and recent shades stay on this device. Sharing sends your export to the app you select. Your hosting provider may log page requests."
            : page === 9
              ? "Use photos you have permission to edit. Save backups before clearing browser data. Previews and estimates are planning aids. Check product instructions and physical samples before purchase."
              : "Dutta Colour World is an independently operated paint retail and colour visualization platform. Berger Paints and associated trademarks belong to their respective owners. Brand references are used for product identification and informational purposes. Digital colour previews are approximate and may differ from actual paint finishes. Customers should confirm shades using official physical shade cards before purchase."}
      </p>
      <a href="https://www.bergerpaints.com/colour/colour-catalogue">
        Berger Paints India · Official catalogue ↗
      </a>
    </article>
  );
}
