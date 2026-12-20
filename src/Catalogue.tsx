import { useState } from "react";
import { Heart, Copy, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  shades,
  matches,
  light,
  rgb,
  type Shade,
  useStore,
  useWords,
  notify,
} from "./store";
export function useApply() {
  const go = useNavigate();
  return (palette: Shade[]) => {
    useStore.setState({ palette });
    go("/visualizer");
  };
}
export function Catalogue({
  choose,
  selected,
  featured = false,
}: {
  choose?: (s: Shade) => void;
  selected?: Shade;
  featured?: boolean;
}) {
  const t = useWords(),
    apply = useApply(),
    [q, Q] = useState(""),
    [family, F] = useState(""),
    [filter, B] = useState(""),
    [page, P] = useState(0),
    [fav, A] = useState<string[]>(JSON.parse(localStorage.fav || "[]")),
    [compare, C] = useState<Shade[]>([]),
    [detail, D] = useState<Shade>();
  const key = (s: Shade) => s.shadeCode || s.shadeName;
  const recent: string[] = JSON.parse(localStorage.recent || "[]");
  const list = shades.filter(
    (s) =>
      matches(s, q) &&
      (!family || s.family === family) &&
      (!filter ||
        filter === "Light first" ||
        (filter === "Favourites"
          ? fav.includes(key(s))
          : filter === "Recent"
            ? recent.includes(key(s))
            : rgb(s.hex)[0] > rgb(s.hex)[2] === (filter === "Warm"))),
  );
  if (
    filter === "Light first" ||
    ((family || q.trim()) &&
      list.length &&
      list.every((s) => s.family === list[0].family))
  )
    list.sort((a, b) => light(b) - light(a));
  const reset = () => {
    F("");
    Q("");
    B("");
    P(0);
  };
  return (
    <div className={choose ? "compact" : ""}>
      {!featured && (
        <div className="row" onChange={() => P(0)}>
          <input
            type="search"
            aria-label={t[16]}
            placeholder={t[16]}
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
          <select
            aria-label="Family"
            value={family}
            onChange={(e) => F(e.target.value)}
          >
            <option value="">All families</option>
            {[...new Set(shades.map((s) => s.family))].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            aria-label="Filter"
            value={filter}
            onChange={(e) => B(e.target.value)}
          >
            <option value="">All shades</option>
            {["Light first", "Warm", "Cool", "Favourites", "Recent"].map(
              (x) => (
                <option key={x}>{x}</option>
              ),
            )}
          </select>
        </div>
      )}
      {!featured && (
        <>
          <div className="family-strip">
            {[...new Set(shades.map((s) => s.family))].map((f) => (
              <button
                key={f}
                aria-pressed={family === f}
                onClick={() => {
                  reset();
                  F(f === family ? "" : f);
                }}
              >
                <i
                  style={{
                    background: shades.find((s) => s.family === f)?.hex,
                  }}
                />
                {f}
              </button>
            ))}
          </div>
          <div className="row">
            <small role="status">
              {list.length} shades
              {list.length && list.every((s) => s.family === list[0].family)
                ? " · " + list[0].family
                : ""}
            </small>
            {(q || family || filter) && (
              <button onClick={reset}>Clear filters</button>
            )}
          </div>
        </>
      )}
      {compare.length > 0 && (
        <div className="row">
          {compare.map((s) => (
            <button
              key={key(s)}
              onClick={() => C(compare.filter((a) => a !== s))}
            >
              <i style={{ background: s.hex }} />
              {key(s)} ×
            </button>
          ))}
        </div>
      )}
      <div className="swatches">
        {list.slice(page * 24, page * 24 + (featured ? 6 : 24)).map((s) => (
          <div className="card" key={key(s)}>
            <button
              className="chip"
              aria-pressed={
                choose ? !!selected && key(selected) === key(s) : undefined
              }
              onClick={() => {
                localStorage.recent = JSON.stringify(
                  [key(s), ...recent.filter((k) => k !== key(s))].slice(0, 24),
                );
                if (choose) choose(s);
                else D(s);
              }}
            >
              <span style={{ background: s.hex }} />
              <b>{s.shadeName}</b>
              <small>{s.shadeCode || s.hex}</small>
            </button>
            {!choose && (
              <button
                aria-label="Favourite"
                className="heart"
                onClick={() => {
                  const a = fav.includes(key(s))
                    ? fav.filter((k) => k !== key(s))
                    : [...fav, key(s)];
                  A(a);
                  localStorage.fav = JSON.stringify(a);
                }}
              >
                <Heart
                  size={16}
                  fill={fav.includes(key(s)) ? "coral" : "none"}
                />
              </button>
            )}
          </div>
        ))}
      </div>
      {!list.length && <p>No matching shades</p>}
      {!featured && (
        <div className="row">
          {page > 0 && <button onClick={() => P(page - 1)}>Previous</button>}
          {list.length > (page + 1) * 24 && (
            <button onClick={() => P(page + 1)}>Next</button>
          )}
        </div>
      )}
      <small>
        Uncoded shades are independent demos. Screen colours are approximate.
      </small>
      {detail && (
        <div className="veil" onClick={() => D(undefined)}>
          <article onClick={(e) => e.stopPropagation()}>
            <button className="float-right" onClick={() => D(undefined)}>
              Close
            </button>
            <h2>{detail.shadeName}</h2>
            <div
              className="h-40 rounded-xl"
              style={{ background: detail.hex }}
            />
            <p>
              {detail.family} ·{" "}
              {light(detail) > 180
                ? "Light"
                : light(detail) > 100
                  ? "Medium"
                  : "Dark"}{" "}
              · {detail.hex} · RGB {rgb(detail.hex).join(", ")}
            </p>
            {detail.sourceUrl ? (
              <a href={detail.sourceUrl}>Berger · {detail.shadeCode} ↗</a>
            ) : (
              "Demo shade"
            )}
            <div className="row">
              <button
                onClick={() => {
                  C([...new Set([...compare, detail])]);
                  D(undefined);
                }}
              >
                Compare
              </button>
              <button
                onClick={() =>
                  navigator.clipboard
                    .writeText(detail.shadeCode || detail.hex)
                    .then(() => notify("Copied"))
                    .catch(() => notify("Copy unavailable"))
                }
              >
                <Copy />
                Copy code
              </button>
              <button className="primary" onClick={() => apply([detail])}>
                Apply to wall <ArrowRight />
              </button>
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
