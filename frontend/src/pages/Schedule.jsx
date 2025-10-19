// src/pages/Schedule.jsx
import { useEffect, useMemo, useState } from "react";
import { addDays, eachHourOfInterval, format } from "date-fns";
import { CalendarDays, Clock, RefreshCw, Circle } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";


function toISO(d) {
  // d can be Date or 'YYYY-MM-DD'
  if (typeof d === 'string') return d;
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0,10);
}
function toTimeStr(date) {
  return format(date, "HH:mm");
}
function timeAddMinutes(isoDate, isoTime, minutes) {
  const base = new Date(`${isoDate}T${isoTime}:00`);
  const end = new Date(base.getTime() + minutes * 60000);
  return toTimeStr(end);
}
function groupByDay(entries) {
  const map = new Map();
  entries.forEach(e => {
    const key = e.day; // 'YYYY-MM-DD'
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(e);
  });
  // סדר כרונולוגי יומי
  for (const [_k, arr] of map) arr.sort((a,b) => a.time_slot.localeCompare(b.time_slot));
  return map;
}

// צבע קבוע לכל קורס (fallback אם אין color בקורס)
const DEFAULT_COLORS = [
  "#3B82F6", "#06B6D4", "#10B981", "#84CC16", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899",
];
function colorForCourse(courseId, courses) {
  if (!courseId) return "#64748b"; // no course
  const c = courses.find(c => c.id === courseId);
  if (!c) return DEFAULT_COLORS[courseId % DEFAULT_COLORS.length] || "#3B82F6";
  if (c.color) return c.color;
  // גזירת צבע עקבי לפי id
  const idx = Math.abs(Number(courseId)) % DEFAULT_COLORS.length;
  return DEFAULT_COLORS[idx];
}

export default function Schedule() {
  const [weekStart, setWeekStart] = useState(() => toISO(new Date()));
  const [startHour, setStartHour] = useState(9);
  const [endHour, setEndHour] = useState(20);
  const [entries, setEntries] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const gridHours = useMemo(() => {
    const start = new Date(`${weekStart}T00:00:00`);
    return eachHourOfInterval({
      start: new Date(start.getFullYear(), start.getMonth(), start.getDate(), startHour, 0),
      end:   new Date(start.getFullYear(), start.getMonth(), start.getDate(), endHour, 0),
    });
  }, [weekStart, startHour, endHour]);

  const days = useMemo(() => {
    const start = new Date(`${weekStart}T00:00:00`);
    return Array.from({ length: 7 }).map((_, i) => addDays(start, i));
  }, [weekStart]);

  const fetchWeek = async () => {
    try {
      setLoading(true);
      const [data, cs] = await Promise.all([
        api.getWeekSchedule(weekStart),
        api.getCourses()
      ]);
      setEntries(Array.isArray(data) ? data : []);
      setCourses(Array.isArray(cs) ? cs : []);
    } catch (e) {
      toast.error("Failed to load schedule");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchWeek(); /* on week change */ }, [weekStart]);

  const onGenerate = async () => {
    if (startHour < 0 || endHour > 24 || startHour >= endHour) {
      toast.error("Invalid hours (start must be < end, between 0–24)");
      return;
    }
    try {
      setBusy(true);
      await api.generateSchedule({
        week_start: weekStart,
        start_hour: startHour,
        end_hour: endHour,
      });
      await fetchWeek();
      toast.success("Weekly schedule generated");
    } catch (e) {
      const msg = e?.response?.data?.detail || e.message || "Generation failed";
      toast.error(String(msg));
    } finally {
      setBusy(false);
    }
  };

  const grouped = useMemo(() => groupByDay(entries), [entries]);

  // הצגת אזהרות מינוריות (למשל בלוקים שיוצאים מגבולות היום)
  const boundsHint = useMemo(() => {
    const issues = [];
    entries.forEach(e => {
      const s = new Date(`${e.day}T${e.time_slot}:00`);
      const eh = s.getHours() + s.getMinutes() / 60 + (e.duration || 0)/60;
      if (s.getHours() < startHour || eh > endHour) {
        issues.push(e.id);
      }
    });
    return issues.length ? `Some blocks are outside ${startHour}:00–${endHour}:00` : null;
  }, [entries, startHour, endHour]);

  return (
    <div className="p-6 space-y-6">
      {/* Header / Controls */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Weekly Study Schedule</h1>
          <p className="text-gray-600 mt-1">
            Auto-planned from your tasks by course & priority, before each deadline.
          </p>
          {boundsHint && (
            <div className="mt-2 text-xs text-amber-600">{boundsHint}</div>
          )}
        </div>

        <div className="bg-white rounded-2xl shadow p-4 flex flex-wrap items-end gap-3">
          <div className="flex flex-col">
            <label className="text-xs text-gray-500 mb-1">Week start</label>
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-gray-500" />
              <input
                type="date"
                value={weekStart}
                onChange={(e) => setWeekStart(e.target.value)}
                className="border rounded-lg px-3 py-1.5 text-sm"
                class="border-2 border-blue-500 bg-blue-50 text-blue-900 
                rounded-lg px-3 py-1.5 text-sm font-medium 
                focus:ring-2 focus:ring-blue-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col">
            <label className="text-xs text-gray-500 mb-1">Start hour</label>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-500" />
              <input
                type="number"
                min={0}
                max={23}
                value={startHour}
                onChange={(e) => setStartHour(Number(e.target.value))}
                className="w-20 border rounded-lg px-3 py-1.5 text-sm"
                class="border-2 border-blue-500 bg-blue-50 text-blue-900 
                rounded-lg px-3 py-1.5 text-sm font-medium 
                focus:ring-2 focus:ring-blue-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col">
            <label className="text-xs text-gray-500 mb-1">End hour</label>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-500" />
              <input
                type="number"
                min={1}
                max={24}
                value={endHour}
                onChange={(e) => setEndHour(Number(e.target.value))}
                className="w-20 border rounded-lg px-3 py-1.5 text-sm"
                class="border-2 border-blue-500 bg-blue-50 text-blue-900 
                rounded-lg px-3 py-1.5 text-sm font-medium 
                focus:ring-2 focus:ring-blue-400 focus:outline-none"
              />
            </div>
          </div>

          <button
            onClick={onGenerate}
            disabled={busy}
            className={`ml-auto inline-flex items-center gap-2 rounded-xl px-4 py-2 text-white transition
              ${busy ? 'bg-gray-400' : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:opacity-95'}`}
          >
            <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
            {busy ? 'Generating...' : 'Generate schedule'}
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="bg-white rounded-2xl shadow overflow-hidden">
        {/* Column headers */}
        <div className="grid grid-cols-8 border-b bg-gray-50">
          <div className="p-3 text-xs font-semibold text-gray-500">Time</div>
          {days.map((d, i) => (
            <div key={i} className="p-3 text-center">
              <div className="text-xs text-gray-500">{format(d, "EEE")}</div>
              <div className="text-sm font-semibold">{format(d, "MMM d")}</div>
            </div>
          ))}
        </div>

        {/* Rows */}
        <div className="grid grid-cols-8">
          {/* Time ruler */}
          <div className="border-r">
            {gridHours.map((h, i) => (
              <div key={i} className="h-16 border-b px-3 py-2 text-xs text-gray-500">
                {format(h, "HH:mm")}
              </div>
            ))}
          </div>

          {/* Day columns */}
          {days.map((d, colIdx) => {
            const iso = toISO(d);
            const dayEntries = (grouped.get(iso) || []);
            return (
              <div key={colIdx} className="relative border-r">
                {/* background hour lines */}
                {gridHours.map((_, i) => (
                  <div key={i} className="h-16 border-b" />
                ))}

                {/* blocks */}
                <div className="absolute inset-0 p-1">
                  {dayEntries.map((e) => {
                    const start = new Date(`${e.day}T${e.time_slot}`);
                    const startFloat = start.getHours() + start.getMinutes()/60;
                    const topPctRaw = (startFloat - startHour) / (endHour - startHour);
                    const heightPctRaw = (e.duration / 60) / (endHour - startHour);
                    const topPct = Math.max(0, Math.min(100, topPctRaw * 100));
                    const heightPct = Math.max(8, heightPctRaw * 100);

                    const courseId = e.course_id ?? null;
                    const courseColor = colorForCourse(courseId, courses);
                    const gradient = `linear-gradient(135deg, ${courseColor}, #1E40AF)`;
                    const courseName = courseId
                      ? (courses.find(c => c.id === courseId)?.name ?? `Course #${courseId}`)
                      : 'No course';

                    const label = e.label || e.task_title || "Study block";
                    const endTime = timeAddMinutes(e.day, e.time_slot, e.duration);

                    return (
                       <div
                        key={e.id}
                        className="absolute left-1 right-1 rounded-2xl shadow-lg text-xs p-2"
                        style={{
                          top: `${topPct}%`,
                          height: `${heightPct}%`,
                          background: gradient,
                          border: '1px solid rgba(0,0,0,0.15)',
                        }}
                        title={`${label} • ${courseName} (${e.time_slot.substring(0,5)}–${endTime})`}
                      >
                        <div className="font-semibold truncate text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
                        {e.label || 'Study'}
                      </div>
                      <div className="text-white/95 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
                        {String(e.time_slot).slice(0,5)}–{timeAddMinutes(e.day, e.time_slot, e.duration)}
                      </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend by course */}
      <div className="bg-white rounded-2xl shadow p-4">
        <div className="text-sm font-semibold mb-3 text-gray-800">Courses legend</div>
        <div className="flex flex-wrap gap-4">
          <LegendPill label="No course" color="#64748b" />
          {courses.map(c => (
            <LegendPill key={c.id} label={c.name} color={colorForCourse(c.id, courses)} />
          ))}
        </div>
        <div className="mt-3 text-xs text-gray-500">
          Tip: Tasks are split to blocks and placed before deadlines. Priorities: urgent &gt; high &gt; medium &gt; low.
        </div>
      </div>
    </div>
  );
}

function LegendPill({ label, color }) {
  return (
    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs">
      <Circle className="w-3 h-3" style={{ color }} />
      <span className="text-gray-700">{label}</span>
    </div>
  );
}
