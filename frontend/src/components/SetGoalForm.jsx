import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/lib/auth.jsx';
import { api } from '@/lib/api';
import { toast } from 'sonner';

export function SetGoalForm({ onGoalSet, onCancel }) {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    title: '',
    target_hours: '',
    deadline: '',
    description: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    // keep number field as string in state; convert right before sending
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const payload = {
        title: formData.title,
        description: formData.description || undefined,
        target_hours: formData.target_hours ? Number(formData.target_hours) : undefined,
        deadline: formData.deadline || undefined,
        user_id: user?.id
      };

      const newGoal = await api.createGoal(payload);
      toast.success('Goal set successfully!');
      onGoalSet?.(newGoal);
    } catch (err) {
      const msg = err?.message || 'Failed to set goal.';
      setError(msg);
      toast.error(`Failed to set goal: ${msg}`);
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
        <Label htmlFor="title">Goal Title</Label>
        <Input
          id="title"
          name="title"
          type="text"
          placeholder="e.g., Finish DS&A chapter 1–3"
          value={formData.title}
          onChange={handleChange}
          required
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="target_hours">Target Hours</Label>
          <Input
            id="target_hours"
            name="target_hours"
            type="number"
            min="0"
            step="0.5"
            placeholder="e.g., 8"
            value={formData.target_hours}
            onChange={handleChange}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="deadline">Deadline</Label>
          <Input
            id="deadline"
            name="deadline"
            type="date"
            value={formData.deadline}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description (optional)</Label>
        <Textarea
          id="description"
          name="description"
          placeholder="Notes or criteria for success"
          value={formData.description}
          onChange={handleChange}
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={loading}>
          {loading ? 'Saving…' : 'Set Goal'}
        </Button>
      </div>
    </form>
  );
}
