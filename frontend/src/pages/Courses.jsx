import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { AddCourseForm } from '@/components/AddCourseForm';
import { EditCourseForm } from '@/components/EditCourseForm';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { Pencil, Trash2, BookOpen } from 'lucide-react';

/* --------- helpers for color/contrast ---------- */
function hexToRgb(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '#3B82F6');
  return m ? { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) } : { r: 59, g: 130, b: 246 };
}
function textOn(hex) {
  const { r, g, b } = hexToRgb(hex);
  // relative luminance
  const L = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const lum = 0.2126 * L(r) + 0.7152 * L(g) + 0.0722 * L(b);
  return lum > 0.5 ? '#0B1220' : '#FFFFFF'; // dark text on light colors, white on dark
}
function shade(hex, amount = 0) {
  // amount in [-20..20]; negative = darker, positive = lighter
  const { r, g, b } = hexToRgb(hex);
  const adj = (v) => Math.max(0, Math.min(255, Math.round(v + (amount / 20) * (amount > 0 ? (255 - v) : v))));
  return `rgb(${adj(r)}, ${adj(g)}, ${adj(b)})`;
}
/* ----------------------------------------------- */

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    try {
      setLoading(true);
      const list = await api.getCourses();
      setCourses(list);
    } catch (e) {
      console.error(e);
      toast.error('Failed to load courses');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

 const onCourseAdded = (created) => {
   if (created) setCourses((prev) => [created, ...prev]);
   setShowAdd(false);
   load();
 };
  const onCourseSaved = (updated) => {
    setCourses((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    setEditing(null);
  };
  const onDelete = async (id) => {
    if (!window.confirm('Delete this course?')) return;
    try {
      await api.deleteCourse(id);
      setCourses((prev) => prev.filter((c) => c.id !== id));
      toast.success('Course deleted');
    } catch (e) {
      console.error(e);
      toast.error('Delete failed');
    }
  };
  const fmtDate = (d) => (d ? new Date(d).toLocaleDateString() : '—');

  return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Courses</h1>
            <p className="text-gray-600 mt-1">Manage your courses here.</p>
          </div>
          {!editing && (
            <Button onClick={() => setShowAdd((v) => !v)}>
              {showAdd ? 'Close' : 'Add New Course'}
            </Button>
          )}
        </div>

        {showAdd && !editing && (
          <div className="rounded-2xl border p-4 bg-white/5">
            <AddCourseForm onCourseAdded={onCourseAdded} onCancel={() => setShowAdd(false)} />
          </div>
        )}

        {editing && (
          <div className="rounded-2xl border p-4 bg-white/5">
            <EditCourseForm course={editing} onSaved={onCourseSaved} onCancel={() => setEditing(null)} />
          </div>
        )}

        {loading ? (
          <div className="text-sm opacity-70">Loading courses…</div>
        ) : courses.length === 0 ? (
          <div className="rounded-2xl border p-8 text-center opacity-80">
            No courses yet. Click <b>Add New Course</b> to create your first one.
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {courses.map((c) => {
              const fg = textOn(c.color || '#3B82F6');
              return (
                <div
                  key={c.id}
                  className="rounded-2xl overflow-hidden shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-2xl"
                  style={{
                    background: `linear-gradient(135deg, ${shade(c.color, -6)} 0%, ${shade(c.color, 8)} 100%)`,
                    color: fg,
                  }}
                >
                  {/* flex column so we can have top actions, centered title, bottom chips */}
                  <div className="p-4 h-48 sm:h-52 flex flex-col">
                    {/* Top-right actions (no icon on the left) */}
                    <div className="flex justify-end gap-2">
                      <button
                        className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 backdrop-blur-sm text-sm font-medium"
                        onClick={() => setEditing(c)}
                      >
                        <span className="inline-flex items-center gap-1">
                          <Pencil className="w-4 h-4" /> <span className="hidden sm:inline">Edit</span>
                        </span>
                      </button>
                      <button
                        className="px-2.5 py-1 rounded-lg bg-black/25 hover:bg-black/35 text-white/95 text-sm font-medium"
                        onClick={() => onDelete(c.id)}
                      >
                        <span className="inline-flex items-center gap-1">
                          <Trash2 className="w-4 h-4" /> <span className="hidden sm:inline">Delete</span>
                        </span>
                      </button>
                    </div>

                    {/* Centered course name */}
                    <div className="flex-1 grid place-items-center">
                      <h3 className="text-xl font-bold tracking-wide text-white/95 drop-shadow-sm text-center px-2">
                        {c.name}
                      </h3>
                    </div>

                    {/* Bottom info chips */}
                    <div className="mt-auto flex gap-3 pt-1">
                      <div className="px-3 py-2 rounded-xl bg-white/22 backdrop-blur-sm text-sm">
                        Weekly hours: <b>{c.weekly_hours}</b>
                      </div>
                      <div className="px-3 py-2 rounded-xl bg-white/22 backdrop-blur-sm text-sm">
                        Exam: <b>{fmtDate(c.exam_date)}</b>
                      </div>
                    </div>
                  </div>

                  {/* Optional description under the chips */}
                  {c.description && (
                    <div className="px-4 pb-4">
                      <div className="rounded-xl bg-black/15 text-white/95 p-3 text-sm line-clamp-2">
                        {c.description}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}


          </div>
        )}
      </div>
    
  );
}
