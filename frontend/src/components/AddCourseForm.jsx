import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/lib/auth.jsx';
import { api } from '@/lib/api';
import { toast } from 'sonner';

export function AddCourseForm({ onCourseAdded, onCancel }) {
  // If you don't need the user here, you can remove this line safely.
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    name: '',                 // required by backend
    weekly_hours: 3,          // required by backend
    exam_date: '',            // optional; send null if empty
    description: '',
    color: '#6366F1',         // default color
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? Number(value) : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
       if (!formData.name.trim()) {
       throw new Error('Name is required');
     }
      const payload = {
        name: formData.name,
        weekly_hours: Number(formData.weekly_hours),
        exam_date: formData.exam_date ? formData.exam_date : null,
        description: formData.description || null,
        color: formData.color || '#3B82F6',
      };

      const newCourse = await api.createCourse(payload);
      toast.success('Course added successfully!');
      onCourseAdded(newCourse);
      +     setFormData({
       name: '',
       weekly_hours: 3,
       exam_date: '',
       description: '',
       color: '#6366F1',
     });
    } catch (err) {
      setError(err.message || 'Failed to add course.');
      toast.error('Failed to add course: ' + (err.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">
          {error}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="name">Course Name</Label>
        <Input
          id="name"
          name="name"
          type="text"
          placeholder="e.g., Data Structures & Algorithms"
          value={formData.name}
          onChange={handleChange}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="weekly_hours">Weekly Hours</Label>
        <Input
          id="weekly_hours"
          name="weekly_hours"
          type="number"
          min={1}
          step={1}
          value={formData.weekly_hours}
          onChange={handleChange}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="exam_date">Exam Date (optional)</Label>
        <Input
          id="exam_date"
          name="exam_date"
          type="date"
          value={formData.exam_date}
          onChange={handleChange}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          placeholder="Brief description of the course"
          value={formData.description}
          onChange={handleChange}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="color">Course Color</Label>
        <Input
          id="color"
          name="color"
          type="color"
          value={formData.color}
          onChange={handleChange}
          className="w-full h-10"
        />
      </div>

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? 'Adding Course...' : 'Add Course'}
        </Button>
      </div>
    </form>
  );
}
