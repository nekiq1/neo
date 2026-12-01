// Формы админки строятся по описанию полей.
import { useState } from "react";
import { api, asset } from "../data";
import { Icon } from "../icons";

export type Field = { k: string; l: string; t?: "area" | "number" | "bool" | "lines" | "image" | "images" | "color" | "date"; hint?: string };
type Rec = Record<string, any>;

/** Уменьшает фото в браузере перед загрузкой, чтобы сайт оставался быстрым. */
async function shrink(file: File) {
  const bmp = await createImageBitmap(file);
  for (const [side, q] of [[1600, 0.84], [1600, 0.72], [1200, 0.72], [900, 0.65]]) {
    const k = Math.min(1, side / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    let url = c.toDataURL("image/webp", q);
    if (!url.startsWith("data:image/webp")) url = c.toDataURL("image/jpeg", q);
    if (url.length < 800_000) return url;
  }
  throw new Error("Фото слишком большое");
}

function Images({ value, onChange, many, online }: { value: string[]; onChange: (v: string[]) => void; many: boolean; online: boolean }) {
  const [state, setState] = useState("");
  const add = async (files: FileList) => {
    setState("Загружаю…");
    try {
      const urls: string[] = [];
      for (const f of Array.from(files)) urls.push((await api<{ url: string }>("admin/upload", "POST", { data: await shrink(f) })).url);
      onChange(many ? [...value, ...urls] : urls.slice(0, 1));
      setState("Загружено. Не забудьте сохранить.");
    } catch (e) { setState((e as Error).message); }
  };
  return (
    <div className="imgs">
      {value.map((src, i) => (
        <figure key={src + i}>
          {asset(src) ? <img src={asset(src)} alt="" /> : <span>{src}</span>}
          <div>
            {many && i > 0 && <button type="button" onClick={() => { const v = [...value]; [v[i - 1], v[i]] = [v[i], v[i - 1]]; onChange(v); }} aria-label="Левее"><Icon n="arrowLeft" size={16} /></button>}
            <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Убрать фото"><Icon n="trash" size={16} /></button>
          </div>
        </figure>
      ))}
      {online ? <label className="drop-file"><Icon n="upload" />{many ? "Добавить фото" : "Загрузить фото"}<input type="file" accept="image/*" multiple={many} onChange={(e) => { if (e.target.files?.length) add(e.target.files); e.target.value = ""; }} /></label>
        : <p className="note">Загрузка фото работает на сервере. Здесь положите файл в public/work и впишите путь в JSON.</p>}
      {state && <p className="note" role="status">{state}</p>}
    </div>
  );
}

export function Fields({ fields, value, onChange, online }: { fields: Field[]; value: Rec; onChange: (v: Rec) => void; online: boolean }) {
  return (
    <div className="fields">
      {fields.map((f) => {
        const v = value[f.k];
        const set = (x: unknown) => onChange({ ...value, [f.k]: x });
        if (f.t === "bool") return <label key={f.k} className="check"><input type="checkbox" checked={!!v} onChange={(e) => set(e.target.checked)} />{f.l}</label>;
        if (f.t === "image" || f.t === "images") {
          const many = f.t === "images";
          return <div key={f.k} className="wide"><span className="lbl">{f.l}</span><Images many={many} online={online} value={many ? v || [] : v ? [v] : []} onChange={(x) => set(many ? x : x[0] || "")} /></div>;
        }
        return (
          <label key={f.k} className={f.t === "area" || f.t === "lines" ? "wide" : ""}>
            <span className="lbl">{f.l}</span>
            {f.t === "area" ? <textarea rows={3} value={v ?? ""} onChange={(e) => set(e.target.value)} />
              : f.t === "lines" ? <textarea rows={4} value={(v ?? []).join("\n")} onChange={(e) => set(e.target.value.split("\n"))} onBlur={(e) => set(e.target.value.split("\n").map((x) => x.trim()).filter(Boolean))} />
              : <input type={f.t || "text"} min={f.t === "number" ? 0 : undefined} value={v ?? (f.t === "color" ? "#2ee6a6" : "")} onChange={(e) => set(f.t === "number" ? Number(e.target.value) : e.target.value)} />}
            {f.hint && <small>{f.hint}</small>}
          </label>
        );
      })}
    </div>
  );
}

export function List({ title, items, fields, onChange, blank, name, online }: { title: string; items: Rec[]; fields: Field[]; onChange: (v: any[]) => void; blank: () => Rec; name: (x: Rec) => string; online: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  const move = (i: number, d: number) => { const v = [...items]; [v[i], v[i + d]] = [v[i + d], v[i]]; onChange(v); setOpen(open === i ? i + d : null); };
  return (
    <section className="panel">
      <div className="panel-head"><h2>{title}</h2><button type="button" className="btn sm" onClick={() => { onChange([...items, blank()]); setOpen(items.length); }}><Icon n="plus" size={16} />Добавить</button></div>
      {!items.length && <p className="note">Пока пусто. Нажмите «Добавить».</p>}
      {items.map((x, i) => (
        <div className="item" key={i}>
          <div className="item-head">
            <button type="button" className="item-name" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>{name(x) || "Без названия"}</button>
            <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Выше"><Icon n="up" size={16} /></button>
            <button type="button" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Ниже"><Icon n="down" size={16} /></button>
            <button type="button" onClick={() => { if (confirm(`Удалить «${name(x) || "элемент"}»?`)) { onChange(items.filter((_, j) => j !== i)); setOpen(null); } }} aria-label="Удалить"><Icon n="trash" size={16} /></button>
          </div>
          {open === i && <Fields fields={fields} value={x} online={online} onChange={(n) => onChange(items.map((y, j) => (j === i ? n : y)))} />}
        </div>
      ))}
    </section>
  );
}
