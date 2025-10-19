import { useState, useEffect, useRef } from 'react';
import {
  BookOpen, CheckSquare, Clock, Calendar, Play, Pause, Plus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AddCourseForm } from '@/components/AddCourseForm';
import { AddTaskForm } from '@/components/AddTaskForm';
import { SetGoalForm } from '@/components/SetGoalForm';
import { useAuth } from '@/lib/auth.jsx';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import useSessionTimer from '../hooks/useSessionTimer';

// ===== Helpers (pure) =====
const hoursBetween = (startISO, endISO) => {
  if (!startISO || !endISO) return 0;
  const start = new Date(startISO).getTime();
  const end = new Date(endISO).getTime();
  return Math.max(0, (end - start) / 3600000); // hours
};

const getBaseHours = (stats) => {
  if (!stats) return 0;
  if (typeof stats.total_study_seconds === 'number') {
    return stats.total_study_seconds / 3600;
  }
  const h = Number(stats.total_study_hours || 0);
  return h > 10000 ? h / 3600 : h; // safety if seconds mistakenly stored in hours
};

export function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentTasks, setRecentTasks] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAddCourseDialogOpen, setIsAddCourseDialogOpen] = useState(false);
  const [isAddTaskDialogOpen, setIsAddTaskDialogOpen] = useState(false);
  const [isSetGoalDialogOpen, setIsSetGoalDialogOpen] = useState(false);

  // NEW: persist last ended session duration (hh:mm:ss) to show after ending
  const [lastSessionDuration, setLastSessionDuration] = useState('');

  const duration = useSessionTimer(activeSession);

  // live ticking overlay (for badge)
  const [liveSeconds, setLiveSeconds] = useState(0);
  const liveTimerRef = useRef(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    if (liveTimerRef.current) {
      clearInterval(liveTimerRef.current);
      liveTimerRef.current = null;
    }

    const startISO = activeSession?.start_time || null;
    if (startISO) {
      const startMs = new Date(startISO).getTime();
      const tick = () => {
        const now = Date.now();
        const secs = Math.max(0, Math.floor((now - startMs) / 1000));
        setLiveSeconds(secs);
      };
      tick();
      liveTimerRef.current = window.setInterval(tick, 1000);
    } else {
      setLiveSeconds(0);
    }

    return () => {
      if (liveTimerRef.current) {
        clearInterval(liveTimerRef.current);
        liveTimerRef.current = null;
      }
    };
  }, [activeSession?.start_time]);

  const loadDashboardData = async () => {
    try {
      const [statsData, tasksData, sessionData] = await Promise.all([
        api.getUserStatus(),
        api.getTasks(),
        api.getActiveStudySession()
      ]);
      setStats(statsData);
      setRecentTasks((tasksData || []).slice(0, 5));
      setActiveSession(sessionData || null);

      if (!sessionData) setLiveSeconds(0);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      toast.error('Failed to load dashboard data: ' + (error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const startStudySession = async () => {
    try {
      if (!localStorage.getItem('ssp_token')) {
        toast.error('Please log in first.');
        return;
      }

      const nowIso = new Date().toISOString();
      const session = await api.startStudySession({
        start_time: nowIso,
        session_type: 'study'
      });

      setActiveSession(session?.start_time ? session : { ...session, start_time: nowIso });
      // clear "last session" display when a new session starts
      setLastSessionDuration('');
      toast.success('Study session started!');
    } catch (error) {
      console.error('Failed to start study session:', error);
      toast.error('Failed to start study session: ' + (error?.response?.data?.detail || error.message || 'Unknown error'));
    }
  };

  const endStudySession = async () => {
    try {
      let session = activeSession;
      if (!session?.id) {
        session = await api.getActiveStudySession();
      }
      if (!session?.id) {
        toast.error('No active session to end.');
        return;
      }

      const endIso = new Date().toISOString();

      // Close on server
      try {
        await api.endStudySession({ end_time: endIso, focus_score: 8 });
      } catch (e) {
        if (e?.response?.status === 404 && session?.id) {
          await api.endStudySessionById(session.id, { end_time: endIso, focus_score: 8 });
        } else {
          throw e;
        }
      }

      // Compute delta hours and formatted hh:mm:ss for the ended session
      const deltaHours = hoursBetween(session.start_time, endIso);
      const totalSeconds = Math.floor(deltaHours * 3600);
      const h = Math.floor(totalSeconds / 3600);
      const m = Math.floor((totalSeconds % 3600) / 60);
      const s = totalSeconds % 60;
      const formatted = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

      // Save last session duration so it stays visible after ending
      setLastSessionDuration(formatted);

      // Optimistic local total update (immediate correct total)
      setStats((prev) => {
        const base = getBaseHours(prev);
        const finalTotalHours = base + deltaHours;
        const next = { ...(prev || {}) };
        next.total_study_hours = finalTotalHours;
        next.total_study_seconds = Math.round(finalTotalHours * 3600);
        return next;
      });

      // Stop live timer, clear active
      setActiveSession(null);
      setLiveSeconds(0);

      toast.success(`Session ended. +${deltaHours.toFixed(2)}h added!`);

      // Refresh from server to stay in sync
      const [freshStats, freshActive] = await Promise.all([
        api.getUserStatus(),
        api.getActiveStudySession(),
      ]);
      setStats(freshStats || null);
      setActiveSession(freshActive || null);
    } catch (error) {
      const status = error?.response?.status;
      const detail = error?.response?.data?.detail;
      const msg = detail || error?.message || 'Unknown error';

      console.error('Failed to end study session:', error);
      if (status === 401) toast.error('Session expired. Please log in again.');
      else if (status === 404) toast.error('No active study session found.');
      else if (status === 500) toast.error('Server error while ending session.');
      else toast.error('Failed to end study session: ' + msg);
    }
  };

  const handleDeleteSession = async (id) => {
    try {
      await api.deleteStudySession(id);
      toast.success('Study session deleted!');
      loadDashboardData();
    } catch (error) {
      console.error('Failed to delete session:', error);
      toast.error('Failed to delete session: ' + (error.message || 'Unknown error'));
    }
  };

  const handleCourseAdded = () => {
    setIsAddCourseDialogOpen(false);
    loadDashboardData();
  };

  const handleTaskAdded = () => {
    setIsAddTaskDialogOpen(false);
    loadDashboardData();
  };

  const handleGoalSet = () => {
    setIsSetGoalDialogOpen(false);
    loadDashboardData();
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // ===== Display computations (pure, no side-effects) =====
  const baseHours = getBaseHours(stats);
  let displayHours = baseHours;
  let liveBadge = '';

  if (activeSession?.start_time) {
    const nowISO = new Date().toISOString();
    const currentSessionHours = hoursBetween(activeSession.start_time, nowISO);
    displayHours = baseHours + currentSessionHours;

    const total = Math.floor(currentSessionHours * 3600);
    const hh = Math.floor(total / 3600);
    const mm = Math.floor((total % 3600) / 60);
    const ss = total % 60;
    liveBadge = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')} live`;
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user?.name}!
          </h1>
          <p className="text-gray-600 mt-1">
            Here&apos;s your academic progress overview
          </p>
        </div>
        <div className="flex items-center space-x-4">
          {activeSession ? (
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2 bg-green-50 px-3 py-2 rounded-lg">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium text-green-700">
                  Studying: {duration}
                </span>
              </div>
              <Button onClick={endStudySession} variant="outline" size="sm">
                <Pause className="h-4 w-4 mr-2" />
                End Session
              </Button>
            </div>
          ) : (
            <Button onClick={startStudySession} className="bg-gradient-to-r from-blue-600 to-purple-600">
              <Play className="h-4 w-4 mr-2" />
              Start Studying
            </Button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Study Hours</p>
                <p className="text-2xl font-bold text-gray-900">
                  {lastSessionDuration} 
                </p>

                {/* Live while active; persist last session after ending */}
                {activeSession ? (
                  <p className="text-xs text-gray-500 mt-1">{liveBadge}</p>
                ) : lastSessionDuration ? (
                  <p className="text-xs text-gray-500 mt-1">
                    Last session: {lastSessionDuration}
                  </p>
                ) : null}
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Clock className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Tasks Completed</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats?.tasks_completed || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckSquare className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Active Courses</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats?.courses_count || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <BookOpen className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Tasks */}
        <Card className="lg:col-span-2 border-0 shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Recent Tasks</CardTitle>
                <CardDescription>Your upcoming and recent assignments</CardDescription>
              </div>
              <Link to="/tasks">
                <Button variant="outline" size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Task
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentTasks.length > 0 ? (
                recentTasks.map((task) => (
                  <div key={task.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className={`w-3 h-3 rounded-full ${task.completed ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                      <div>
                        <p className={`font-medium ${task.completed ? 'line-through text-gray-500' : 'text-gray-900'}`}>
                          {task.title}
                        </p>
                        <p className="text-sm text-gray-500">
                          Due: {new Date(task.deadline).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge className={getPriorityColor(task.priority)}>
                        {task.priority}
                      </Badge>
                      <span className="text-sm text-gray-500">
                        {task.estimated_hours}h
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <CheckSquare className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No tasks yet. Create your first task to get started!</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks and shortcuts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Dialog open={isAddCourseDialogOpen} onOpenChange={setIsAddCourseDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full justify-start">
                  <Plus className="h-4 w-4 mr-2" />
                  Add New Course
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Add New Course</DialogTitle>
                </DialogHeader>
                <AddCourseForm
                  onCourseAdded={handleCourseAdded}
                  onCancel={() => setIsAddCourseDialogOpen(false)}
                />
              </DialogContent>
            </Dialog>

            <Dialog open={isAddTaskDialogOpen} onOpenChange={setIsAddTaskDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full justify-start">
                  <CheckSquare className="h-4 w-4 mr-2" />
                  Create Task
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Create New Task</DialogTitle>
                </DialogHeader>
                <AddTaskForm
                  onTaskAdded={handleTaskAdded}
                  onCancel={() => setIsAddTaskDialogOpen(false)}
                />
              </DialogContent>
            </Dialog>

            <Link to="/schedule">
              <Button variant="outline" className="w-full justify-start">
                <Calendar className="h-4 w-4 mr-2" />
                Generate Schedule
              </Button>
            </Link>

            {/* Optional Set Goal dialog */}
            {/* <Dialog open={isSetGoalDialogOpen} onOpenChange={setIsSetGoalDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full justify-start">
                  <Target className="h-4 w-4 mr-2" />
                  Set Goal
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Set New Goal</DialogTitle>
                </DialogHeader>
                <SetGoalForm
                  onGoalSet={handleGoalSet}
                  onCancel={() => setIsSetGoalDialogOpen(false)}
                />
              </DialogContent>
            </Dialog> */}
          </CardContent>
        </Card>
      </div>

      {/* Progress Overview */}
      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle>Weekly Progress</CardTitle>
          <CardDescription>Your study progress this week</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Study Goal Progress</span>
                <span>75%</span>
              </div>
              <Progress value={75} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Task Completion</span>
                <span>60%</span>
              </div>
              <Progress value={60} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Focus Score</span>
                <span>85%</span>
              </div>
              <Progress value={85} className="h-2" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
