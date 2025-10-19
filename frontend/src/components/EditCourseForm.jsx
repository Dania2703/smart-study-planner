// src/components/ui/EditCourseForm.jsx
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { toast } from "sonner";

export function EditCourseForm({ course, onSaved, onCancel }) {
  const [formData, setFormData] = useState({
    name: course.name ?? "",
    weekly_hours: course.weekly_hours ?? 3,
    exam_date: course.exam_date ?? "",
    description: course.description ?? "",
    color: course.color ?? "#6366F1",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const onChange = (e) => {
    const { name, value, type } = e.target;
    setFormData((p) => ({ ...p, [name]: type === "number" ? Number(value) : value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: formData.name,
        weekly_hours: Number(formData.weekly_hours),
        exam_date: formData.exam_date || null,
        description: formData.description || null,
        color: formData.color || "#3B82F6",
      };
      const updated = await api.updateCourse(course.id, payload);
      toast.success("Course updated");
      onSaved(updated);
    } catch (err) {
      setError(err.message || "Update failed");
      toast.error("Update failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error && <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">{error}</div>}

      <div className="space-y-2">
        <Label htmlFor="name">Course Name</Label>
        <Input id="name" name="name" value={formData.name} onChange={onChange} required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="weekly_hours">Weekly Hours</Label>
        <Input id="weekly_hours" name="weekly_hours" type="number" min={1} value={formData.weekly_hours} onChange={onChange} required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="exam_date">Exam Date (optional)</Label>
        <Input id="exam_date" name="exam_date" type="date" value={formData.exam_date ?? ""} onChange={onChange} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" value={formData.description ?? ""} onChange={onChange} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="color">Color</Label>
        <Input id="color" name="color" type="color" value={formData.color} onChange={onChange} className="w-full h-10" />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
      </div>
    </form>
  );
}
