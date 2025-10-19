import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Plus,
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle2,
  Search,
  Edit,
  Trash2,
  Flag,
  BookOpen
} from 'lucide-react';
import { api } from '@/lib/api';
import { format, isToday, isTomorrow, isPast } from 'date-fns';

function todayStr() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10); // YYYY-MM-DD
}

// helpers
function isValidISODate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s);
}
const keyFor = (id) => (id === null || id === undefined || id === '' ? '__none__' : String(id));

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    deadline: todayStr(),       // keep valid so Create is enabled once title exists
    priority: 'medium',
    course_id: '',
    estimated_hours: 1
  });

  // Load tasks + courses on page mount
  useEffect(() => { fetchData(); }, []);

  // Also (re)load courses whenever the dialog opens and ensure date remains valid
  useEffect(() => {
    if (isAddDialogOpen) {
      loadCourses();
      setNewTask((p) => ({
        ...p,
        deadline: isValidISODate(p.deadline) ? p.deadline : todayStr()
      }));
    }
  }, [isAddDialogOpen]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tasksRes, coursesRes] = await Promise.all([
        api.getTasks(),
        api.getCourses()
      ]);
      setTasks(tasksRes);
      setCourses(coursesRes);
    } finally {
      setLoading(false);
    }
  };

  const loadCourses = async () => {
    try {
      const res = await api.getCourses();
      setCourses(res);
    } catch (e) {
      console.error('Failed to load courses for modal:', e);
    }
  };

  // בתוך הקומפוננטה Tasks
const handleToggleComplete = async (taskId, currentCompleted) => {
  // עדכון אופטימי
  setTasks(prev => prev.map(t => t.id === taskId ? { ...t, completed: !currentCompleted } : t));
  try {
    await api.updateTask(taskId, { completed: !currentCompleted });
    // אופציונלי: await fetchData(); // אם את רוצה הסתנכרנות מלאה מהשרת
  } catch (err) {
    console.error('Failed to toggle completion:', err);
    // החזרה לאחור אם נכשל
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, completed: currentCompleted } : t));
  }
};

const handleDeleteTask = async (taskId) => {
  const prevTasks = tasks; // לשחזור במקרה כשל
  // הסרה אופטימית
  setTasks(prev => prev.filter(t => t.id !== taskId));
  try {
    await api.deleteTask(taskId);
    // אופציונלי: await fetchData();
  } catch (err) {
    console.error('Failed to delete task:', err);
    // שחזור הרשימה אם נכשל
    setTasks(prevTasks);
  }
};


  const handleCreateTask = async () => {
  try {
    const payload = {
      title: newTask.title.trim(),
      description: newTask.description ? newTask.description.trim() : null,
      deadline: newTask.deadline,                                        
      priority: newTask.priority,                                        
      course_id: newTask.course_id ? Number(newTask.course_id) : null,   
      estimated_hours: Number(newTask.estimated_hours || 0),             
    };
    if (!payload.title || !payload.deadline) return; // guard

    // 1. Create task on backend
    const created = await api.addTask(payload);

    // 2. Optimistically add to UI so you see it immediately
    setTasks((prev) => [created, ...prev]);

    // 3. Reset filters so it’s not hidden by “Today/Urgent/Completed”
    setFilter("all");
    setSearchTerm("");

    // 4. Close dialog + reset form
    setIsAddDialogOpen(false);
    setNewTask({
      title: "",
      description: "",
      deadline: todayStr(),
      priority: "medium",
      course_id: "",
      estimated_hours: 1,
    });

    // 5. Refresh from backend to stay in sync
    fetchData();
  } catch (error) {
    console.error("Failed to create task:", error);
  }
};


  const getFilteredTasks = () => {
    let filtered = tasks;

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      filtered = filtered.filter(t =>
        t.title.toLowerCase().includes(q) ||
        (t.description ?? '').toLowerCase().includes(q)
      );
    }

    switch (filter) {
      case 'pending':  filtered = filtered.filter(t => !t.completed); break;
      case 'completed':filtered = filtered.filter(t =>  t.completed); break;
      case 'overdue':  filtered = filtered.filter(t => !t.completed && isPast(new Date(t.deadline))); break;
      case 'today':    filtered = filtered.filter(t => !t.completed && isToday(new Date(t.deadline))); break;
      case 'urgent':   filtered = filtered.filter(t => !t.completed && t.priority === 'urgent'); break;
      default: break;
    }

    const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
    return filtered.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (priorityOrder[a.priority] !== priorityOrder[b.priority])
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      return new Date(a.deadline) - new Date(b.deadline);
    });
  };

  // Group tasks by course for display (string keys)
  const groupByCourse = (list) => {
    const map = new Map();
    // prime map with known courses (keeps order stable) using string keys
    courses.forEach(c => map.set(String(c.id), { course: c, items: [] }));
    // add "No course" bucket
    map.set('__none__', { course: null, items: [] });

    list.forEach(t => {
      const key = keyFor(t.course_id);
      if (!map.has(key)) map.set(key, { course: null, items: [] });
      map.get(key).items.push(t);
    });
    // flatten to array and keep only non-empty
    return [...map.values()].filter(group => group.items.length > 0);
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-800 border-red-200';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getDeadlineStatus = (deadline, completed) => {
    if (completed) return { text: 'Completed', color: 'text-green-600' };
    const d = new Date(deadline);
    if (isPast(d)) return { text: 'Overdue', color: 'text-red-600' };
    if (isToday(d)) return { text: 'Due Today', color: 'text-orange-600' };
    if (isTomorrow(d)) return { text: 'Due Tomorrow', color: 'text-yellow-600' };
    return { text: format(d, 'MMM dd'), color: 'text-gray-600' };
  };

  const filteredTasks = getFilteredTasks();
  const grouped = groupByCourse(filteredTasks);
  const isCreateDisabled = newTask.title.trim() === '' || !isValidISODate(newTask.deadline);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Task Management</h1>
          <p className="text-gray-600 mt-2">Organize and track your academic tasks</p>
        </div>

        {/* Add Task Dialog */}
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-blue-600 to-purple-600">
              <Plus className="h-4 w-4 mr-2" />
              Add Task
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[480px]">
            <DialogHeader>
              <DialogTitle>Create New Task</DialogTitle>
              <DialogDescription>Add a new task to your study plan</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  placeholder="Task title"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  placeholder="Task description (optional)"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="deadline">Deadline</Label>
                  <Input
                    id="deadline"
                    type="date"
                    value={newTask.deadline}
                    onChange={(e) => setNewTask({ ...newTask, deadline: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="priority">Priority</Label>
                  <Select
                    value={newTask.priority}
                    onValueChange={(value) => setNewTask({ ...newTask, priority: value })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="course">Course</Label>
                  <Select
                    value={newTask.course_id}
                    onValueChange={(value) => setNewTask({ ...newTask, course_id: value })}
                    disabled={courses.length === 0}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={courses.length ? "Select course" : "No courses yet"} />
                    </SelectTrigger>
                    <SelectContent>
                      {courses.map((course) => (
                        <SelectItem key={course.id} value={String(course.id)}>
                          {course.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {courses.length === 0 && (
                    <p className="text-xs text-gray-500 mt-1">
                      You have no courses yet. Add some in the <a className="underline" href="/courses">Courses</a> page.
                    </p>
                  )}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="estimated_hours">Estimated Hours</Label>
                  <Input
                    id="estimated_hours"
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={newTask.estimated_hours}
                    onChange={(e) => {
                      const v = e.target.value;
                      setNewTask({ ...newTask, estimated_hours: v === '' ? '' : parseFloat(v) });
                    }}
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleCreateTask} disabled={isCreateDisabled}>
                Create Task
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

     

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card><CardContent className="p-4"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-gray-600">Total Tasks</p><p className="text-2xl font-bold">{tasks.length}</p></div><CheckCircle2 className="h-8 w-8 text-blue-600"/></div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-gray-600">Pending</p><p className="text-2xl font-bold">{tasks.filter(t=>!t.completed).length}</p></div><Clock className="h-8 w-8 text-orange-600"/></div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-gray-600">Due Today</p><p className="text-2xl font-bold">{tasks.filter(t=>!t.completed && isToday(new Date(t.deadline))).length}</p></div><Calendar className="h-8 w-8 text-green-600"/></div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-gray-600">Overdue</p><p className="text-2xl font-bold text-red-600">{tasks.filter(t=>!t.completed && isPast(new Date(t.deadline))).length}</p></div><AlertCircle className="h-8 w-8 text-red-600"/></div></CardContent></Card>
      </div>

      {/* Grouped task list by course */}
      <div className="space-y-8">
        {grouped.length ? (
          grouped.map(({ course, items }) => (
            <div key={course ? `course-${course.id}` : 'no-course'}>
              <div className="flex items-center gap-2 mb-3">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ background: course?.color || '#64748b' }}
                />
                <h2 className="text-lg font-semibold text-gray-900">
                  {course ? course.name : 'No course'}
                </h2>
              </div>
              <div className="space-y-4">
                {items.map((task) => {
                  const deadlineStatus = getDeadlineStatus(task.deadline, task.completed);
                  const courseName = courses.find(c => c.id === task.course_id)?.name;
                  return (
                    <Card key={task.id} className={`transition-all hover:shadow-md ${task.completed ? 'opacity-75' : ''}`}>
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-4 flex-1">
                            <Checkbox
                              checked={task.completed}
                              onCheckedChange={(checked) => {
                                const next = checked === true;
                                if (next !== task.completed) {
                                  handleToggleComplete(task.id, task.completed);
                                }
                              }}
                              className="mt-1"
                            />
                            <div className="flex-1 space-y-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className={`text-lg font-semibold ${task.completed ? 'line-through text-white' : 'text-white'}`}>
                                  {task.title}
                                </h3>
                                <Badge className={getPriorityColor(task.priority)}>
                                  <Flag className="h-3 w-3 mr-1" />
                                  {task.priority}
                                </Badge>
                                {courseName && (
                                  <Badge variant="outline">
                                    <BookOpen className="h-3 w-3 mr-1" />
                                    {courseName}
                                  </Badge>
                                )}
                              </div>
                              {task.description && (
                                <p className={`text-sm ${task.completed ? 'text-gray-400' : 'text-gray-600'}`}>
                                  {task.description}
                                </p>
                              )}
                              <div className="flex flex-wrap items-center gap-4 text-sm">
                                <div className={`flex items-center gap-1 ${deadlineStatus.color}`}>
                                  <Calendar className="h-4 w-4" /> {deadlineStatus.text}
                                </div>
                                {typeof task.estimated_hours === 'number' && (
                                  <div className="flex items-center gap-1 text-gray-600">
                                    <Clock className="h-4 w-4" /> {task.estimated_hours}h estimated
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button variant="ghost" size="sm" onClick={() => setEditingTask(task)}><Edit className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="sm" onClick={() => handleDeleteTask(task.id)}><Trash2 className="h-4 w-4" /></Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <CheckCircle2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {filter === 'all' ? 'No tasks yet' : `No ${filter} tasks`}
              </h3>
              <p className="text-gray-600 mb-4">
                {filter === 'all'
                  ? 'Create your first task to get started with your study plan.'
                  : `You don't have any ${filter} tasks at the moment.`}
              </p>
              {filter === 'all' && (
                <Button onClick={() => setIsAddDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Task
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Edit dialog */}
      {editingTask && (
        <Dialog open={!!editingTask} onOpenChange={(o) => !o && setEditingTask(null)}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Edit Task</DialogTitle>
              <DialogDescription>Update task details</DialogDescription>
            </DialogHeader>
            <EditTaskForm
              task={editingTask}
              courses={courses}
              onCancel={() => setEditingTask(null)}
              onSave={async (values) => {
                try {
                  await api.updateTask(editingTask.id, values);
                  setEditingTask(null);
                  fetchData();
                } catch (e) {
                  console.error('Failed to update task:', e);
                }
              }}
            />
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

/* Inline edit form */
function EditTaskForm({ task, courses, onCancel, onSave }) {
  const [form, setForm] = useState({
    title: task.title || '',
    description: task.description || '',
    deadline: task.deadline || todayStr(),
    priority: task.priority || 'medium',
    course_id: task.course_id ? String(task.course_id) : '',
    estimated_hours: task.estimated_hours ?? 1
  });

  return (
    <div className="grid gap-4 py-2">
      <div className="grid gap-2">
        <Label>Title</Label>
        <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      </div>
      <div className="grid gap-2">
        <Label>Description</Label>
        <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label>Deadline</Label>
          <Input type="date" value={form.deadline ?? ''} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
        </div>
        <div className="grid gap-2">
          <Label>Priority</Label>
          <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="urgent">Urgent</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label>Course</Label>
          <Select value={form.course_id} onValueChange={(v) => setForm({ ...form, course_id: v })}>
            <SelectTrigger><SelectValue placeholder="Select course" /></SelectTrigger>
            <SelectContent>
              {courses.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label>Estimated Hours</Label>
          <Input
            type="number" min="0.5" step="0.5"
            value={form.estimated_hours}
            onChange={(e) => {
              const v = e.target.value;
              setForm({ ...form, estimated_hours: v === '' ? '' : parseFloat(v) });
            }}
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
        <Button
          onClick={() =>
            onSave({
              title: form.title.trim(),
              description: form.description ? form.description.trim() : null,
              deadline: form.deadline || null,
              priority: form.priority,
              course_id: form.course_id ? Number(form.course_id) : null,
              estimated_hours: Number.isFinite(Number(form.estimated_hours)) ? Number(form.estimated_hours) : 0,
            })
          }
        >
          Save
        </Button>
      </div>
    </div>
  );
}
