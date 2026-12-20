import { entries, del, set } from "idb-keyval";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { notify, useStore } from "./store";
import type { Layer } from "./paint";
export type Project = {
  id: string;
  name: string;
  created: string;
  modified: string;
  image: string;
  result: string;
  layers: Layer[];
  settings: number[];
};
export function download(href: string, download: string) {
  Object.assign(document.createElement("a"), { href, download }).click();
}
export function exportPalette(p: Project) {
  download(
    "data:application/json;charset=utf-8," +
      encodeURIComponent(
        JSON.stringify(
          p.layers.map(({ name, shade }) => ({ name, shade })),
          null,
          2,
        ),
      ),
    "palette.json",
  );
}
export async function share(result: string) {
  try {
    const files = [
      new File([await (await fetch(result)).blob()], "design.jpg", {
        type: "image/jpeg",
      }),
    ];
    if (navigator.canShare?.({ files }))
      await navigator.share({ files, title: "Dutta Colour World" });
    else {
      download(result, "design.jpg");
      notify("Attach the downloaded photo in WhatsApp");
    }
  } catch {
    notify("Sharing cancelled");
  }
}
export default function Projects() {
  const go = useNavigate(),
    [items, I] = useState<Project[]>();
  function load() {
    entries<string, Project>()
      .then((rows) => I(rows.map((r) => r[1])))
      .catch(() => notify("Local storage unavailable"));
  }
  useEffect(load, []);
  return (
    <div className="grid3">
      {!items ? (
        "Loading…"
      ) : !items.length ? (
        <button onClick={() => go("/visualizer")}>
          Start your first design →
        </button>
      ) : (
        items.map((p) => (
          <article key={p.id}>
            <img src={p.result} alt={p.name} />
            <h2>{p.name}</h2>
            <small>{new Date(p.modified).toLocaleString()}</small>
            <div className="row">
              <button
                onClick={() => {
                  useStore.setState({ project: p.id });
                  go("/visualizer");
                }}
              >
                Edit
              </button>
              <button
                onClick={() => {
                  const name = prompt("Project name", p.name)?.trim();
                  if (name)
                    set(p.id, {
                      ...p,
                      name,
                      modified: new Date().toISOString(),
                    }).then(load);
                }}
              >
                Rename
              </button>
              <button
                onClick={() => {
                  const id = crypto.randomUUID(),
                    created = new Date().toISOString();
                  set(id, {
                    ...p,
                    id,
                    created,
                    modified: created,
                    name: p.name + " copy",
                  }).then(load);
                }}
              >
                Duplicate
              </button>
              <button onClick={() => download(p.result, "room.jpg")}>
                Download
              </button>
              <button onClick={() => exportPalette(p)}>Palette</button>
              <button onClick={() => share(p.result)}>Share</button>
              <button
                onClick={() => {
                  if (confirm("Delete this local project?"))
                    del(p.id).then(load);
                }}
              >
                Delete
              </button>
            </div>
          </article>
        ))
      )}
    </div>
  );
}
