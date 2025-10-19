import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TrendingUp, Clock, Target, Award, BookOpen } from 'lucide-react';
import { api } from '@/lib/api';
import { format } from 'date-fns';

function hoursToHHMM(hoursNum) {
  if (!hoursNum || hoursNum <= 0) return '00:00';
  const h = Math.floor(hoursNum);
  const m = Math.round((hoursNum - h) * 60);
  const mm = m === 60 ? 0 : m;
  const hh = m === 60 ? h + 1 : h;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function Analytics() {
  const [stats, setStats] = useState(null);
  const [weeklyStats, setWeeklyStats] = useState(null);
  const [courseProgress, setCourseProgress] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchAnalytics(); }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const today = new Date();

      const [statsRes, weeklyRes, coursesRes] = await Promise.all([
        api.getAnalyticsStats(),
        api.getAnalyticsWeekly(today), // מבטיח week_start
        api.getAnalyticsCourses(),
      ]);

      setStats(statsRes || null);
      setWeeklyStats(weeklyRes || null);
      setCourseProgress(Array.isArray(coursesRes) ? coursesRes : []);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  const weeklyMinutes = weeklyStats?.total_study_minutes || 0;
  const weeklyHours = weeklyMinutes / 60;
  const weeklyGoalHours = 20; // אפשר להפוך ל־prop/הגדרה בעתיד
  const weeklyPct = Math.min(100, (weeklyHours / weeklyGoalHours) * 100);

  return (
    <div className="container mx-auto p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
          <p className="text-gray-600 mt-2">Comprehensive insights into your study performance</p>
        </div>
        <Button onClick={fetchAnalytics} variant="outline">Refresh Data</Button>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="consistency">Study Consistency</TabsTrigger>
          <TabsTrigger value="courses">Courses</TabsTrigger>
        </TabsList>

        {/* OVERVIEW */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Total Study Hours */}
            <Card>
              <CardHeader className="flex items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Study Hours</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {Number(stats?.total_study_hours || 0).toFixed(1)}h
                </div>
                <p className="text-xs text-muted-foreground">
                  +{weeklyHours.toFixed(1)}h this week
                </p>
              </CardContent>
            </Card>

            {/* Current Streak */}
            <Card>
              <CardHeader className="flex items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats?.current_streak ?? 0} days</div>
                <p className="text-xs text-muted-foreground">Best: {stats?.longest_streak ?? 0} days</p>
              </CardContent>
            </Card>

            {/* Tasks Completed */}
            <Card>
              <CardHeader className="flex items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Tasks Completed</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats?.tasks_completed ?? 0}</div>
                <p className="text-xs text-muted-foreground">
                  +{weeklyStats?.tasks_completed ?? 0} this week
                </p>
              </CardContent>
            </Card>

            {/* Level & Points */}
            <Card>
              <CardHeader className="flex items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Level & Points</CardTitle>
                <Award className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">Level {stats?.level ?? 1}</div>
                <p className="text-xs text-muted-foreground">{stats?.total_points ?? 0} points</p>
              </CardContent>
            </Card>
          </div>

          {/* Weekly Goal */}
          <Card>
            <CardHeader>
              <CardTitle>This Week's Progress</CardTitle>
              <CardDescription>Your study activity for the current week</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Study Time Goal</span>
                  <span className="text-sm text-muted-foreground">
                    {hoursToHHMM(weeklyHours)} / {weeklyGoalHours}h
                  </span>
                </div>
                <Progress value={weeklyPct} className="w-full" />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* CONSISTENCY (ללא Focus Performance) */}
        <TabsContent value="consistency" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Study Consistency</CardTitle>
              <CardDescription>Daily study activity this week</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-2">
                {(weeklyStats?.daily_stats ?? Array.from({ length: 7 }, () => ({
                  date: null, study_minutes: 0,
                }))).map((day, index) => {
                  const label = day?.date
                    ? format(new Date(day.date), 'EEE')
                    : ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][index];
                  const hours = Math.round(((day?.study_minutes || 0) / 60));
                  const active = (day?.study_minutes || 0) > 0;
                  return (
                    <div key={index} className="text-center">
                      <div className="text-xs text-muted-foreground mb-1">{label}</div>
                      <div
                        className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-medium
                        ${active ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'}`}
                      >
                        {hours}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* COURSES */}
        <TabsContent value="courses" className="space-y-6">
          <div className="grid gap-6">
            {courseProgress.length > 0 ? (
              courseProgress.map((course) => {
                const hours = Number(course.total_study_time || 0); // מה־API זה שעות (float)
                return (
                  <Card key={course.course_id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                          <BookOpen className="h-5 w-5" />
                          {course.course_name}
                        </CardTitle>
                        <Badge variant="outline">
                          {Math.round(course.progress_percentage ?? 0)}% Complete
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Progress value={course.progress_percentage ?? 0} className="w-full" />
                      <div className="grid grid-cols-3 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Study Time</p>
                          <p className="font-medium">{hoursToHHMM(hours)} (hh:mm)</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Tasks Done</p>
                          <p className="font-medium">
                            {course.tasks_completed ?? 0}/{course.tasks_total ?? 0}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Progress</p>
                          <p className="font-medium">
                            {Math.round(course.progress_percentage ?? 0)}%
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No Courses Yet</h3>
                  <p className="text-gray-600 mb-4">
                    Add some courses to see detailed progress analytics.
                  </p>
                  <Button disabled>Add Your First Course</Button>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
