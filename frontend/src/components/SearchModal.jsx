import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";

// Simple highlighter: wraps matches with a styled <mark>-like span
function Highlighter({ text = "", query = "" }) {
  const q = (query || "").trim().toLowerCase();
  if (!q) return <>{text}</>;
  const tokens = q.split(/\s+/).filter(Boolean);
  if (!tokens.length) return <>{text}</>;

  // Build a case-insensitive regex that matches any token
  const escaped = tokens.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp(`(${escaped.join("|")})`, "ig");

  const parts = String(text).split(re);
  return (
    <>
      {parts.map((part, i) =>
        re.test(part) ? (
          <span
            key={i}
            className="bg-yellow-200/70 rounded px-0.5"
          >
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

export default function SearchModal({ open, onClose }) {
  const [query, setQuery] = useState("");
  const [courses, setCourses] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [idx, setIdx] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    let alive = true;
    (async () => {
      try {
        const [cs, ts] = await Promise.all([api.getCourses(), api.getTasks()]);
        if (!alive) return;
        setCourses(cs || []);
        setTasks(ts || []);
      } catch (e) {
        console.error("[search] fetch failed", e);
      }
    })();
    setTimeout(() => inputRef.current?.focus(), 0);
    return () => { alive = false; setQuery(""); setIdx(0); };
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const score = (s) => (!q ? 0 : (s.toLowerCase().startsWith(q) ? 0 : 1));

    const mapCourse = (c) => ({
      id: `course-${c.id}`,
      label: c.name,
      sub: `Course • ${c.weekly_hours}h/wk${c.description ? ` • ${c.description}` : ""}`,
      href: "/courses", // route to courses page (or to detail if you add it)
      color: c.color,
      kind: "course",
      weight: score(`${c.name} ${c.description ?? ""}`),
    });

    const mapTask = (t) => ({
      id: `task-${t.id}`,
      label: t.title,
      sub: `Task • ${t.completed ? "Done" : "Open"}${t.description ? ` • ${t.description}` : ""}`,
      href: "/tasks",
      color: "#111827",
      kind: "task",
      weight: score(`${t.title} ${t.description ?? ""}`),
    });

    let list = [...courses.map(mapCourse), ...tasks.map(mapTask)];

    if (q) {
      const tokens = q.split(/\s+/).filter(Boolean);
      list = list.filter(i => {
        const hay = `${i.label} ${i.sub ?? ""}`.toLowerCase();
        // require that every token appears somewhere (AND semantics)
        return tokens.every(t => hay.includes(t));
      });
    }

    return list.sort((a, b) => a.weight - b.weight).slice(0, 30);
  }, [query, courses, tasks]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") { onClose(); return; }
      if (!items.length) return;
      if (e.key === "ArrowDown") { e.preventDefault(); setIdx(i => Math.min(i + 1, items.length - 1)); }
      if (e.key === "ArrowUp")   { e.preventDefault(); setIdx(i => Math.max(i - 1, 0)); }
      if (e.key === "Enter")     { e.preventDefault(); go(items[idx]); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, items, idx]);

  const go = (item) => {
    navigate(item.href);
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100]">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative mx-auto mt-24 w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b">
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search courses or tasks… (e.g. "math", "essay")'
            className="flex-1 outline-none text-sm py-2"
          />
          <button onClick={onClose} className="px-2 py-1 rounded hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="max-h-96 overflow-auto p-2">
          {!items.length ? (
            <div className="px-4 py-6 text-sm text-gray-500">
              {query ? <>No results for <span className="font-medium">&ldquo;{query}&rdquo;</span></> : "No results"}
            </div>
          ) : (
            <ul className="space-y-1">
              {items.map((it, i) => (
                <li key={it.id}>
                  <button
                    onClick={() => go(it)}
                    className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-3
                      ${i === idx ? "bg-gray-100" : "hover:bg-gray-50"}`}
                  >
                    <span className="h-3 w-3 rounded-full shrink-0" style={{ background: it.color }} />
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">
                        <Highlighter text={it.label} query={query} />
                      </div>
                      <div className="text-xs text-gray-500 truncate">
                        <Highlighter text={it.sub} query={query} />
                      </div>
                    </div>
                    <span className="ml-auto text-[10px] text-gray-400 uppercase">{it.kind}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="px-4 py-2 border-t text-[11px] text-gray-500 flex justify-between">
          <div>Type to search. Use ↑/↓ and Enter.</div>
          <div className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded border">Ctrl</kbd>+
            <kbd className="px-1.5 py-0.5 rounded border">K</kbd>
          </div>
        </div>
      </div>
    </div>
  );
}
