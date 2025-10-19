// import { useState, useEffect } from 'react';
// import { Target, Plus, Edit, Trash2 } from 'lucide-react';
// import { Button } from '@/components/ui/button';
// import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
// import { Progress } from '@/components/ui/progress';
// import { SetGoalForm } from '@/components/SetGoalForm';
// import { useAuth } from '@/lib/auth.jsx';
// import { api } from '@/lib/api';
// import { toast } from 'sonner';

// export function Goals() {
//   const { user } = useAuth();
//   const [goals, setGoals] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [isSetGoalDialogOpen, setIsSetGoalDialogOpen] = useState(false);

//   useEffect(() => {
//     if (user) {
//       fetchGoals();
//     }
//   }, [user]);

//   const fetchGoals = async () => {
//     try {
//       setLoading(true);
//       const data = await api.getGoals();
//       setGoals(data);
//     } catch (error) {
//       toast.error('Failed to load goals: ' + (error.message || 'Unknown error'));
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleGoalSet = (newGoal) => {
//     setGoals(prev => [...prev, newGoal]);
//     setIsSetGoalDialogOpen(false);
//   };

//   const handleDeleteGoal = async (goalId) => {
//     if (window.confirm('Are you sure you want to delete this goal?')) {
//       try {
//         await api.deleteGoal(goalId);
//         setGoals(prev => prev.filter(goal => goal.id !== goalId));
//         toast.success('Goal deleted successfully!');
//       } catch (error) {
//         toast.error('Failed to delete goal: ' + (error.message || 'Unknown error'));
//       }
//     }
//   };

//   if (loading) {
//     return (
//       <div className="p-6">
//         <div className="animate-pulse space-y-6">
//           <div className="h-8 bg-gray-200 rounded w-1/4"></div>
//           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//             {[...Array(3)].map((_, i) => (
//               <div key={i} className="h-32 bg-gray-200 rounded"></div>
//             ))}
//           </div>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="p-6 space-y-6">
//       <div className="flex justify-between items-center">
//         <h1 className="text-3xl font-bold text-gray-900">Your Goals</h1>
//         <Dialog open={isSetGoalDialogOpen} onOpenChange={setIsSetGoalDialogOpen}>
//           <DialogTrigger asChild>
//             <Button className="bg-gradient-to-r from-blue-600 to-purple-600">
//               <Plus className="h-4 w-4 mr-2" />
//               Set New Goal
//             </Button>
//           </DialogTrigger>
//           <DialogContent className="sm:max-w-[425px]">
//             <DialogHeader>
//               <DialogTitle>Set New Goal</DialogTitle>
//             </DialogHeader>
//             <SetGoalForm 
//               onGoalSet={handleGoalSet} 
//               onCancel={() => setIsSetGoalDialogOpen(false)}
//             />
//           </DialogContent>
//         </Dialog>
//       </div>

//       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//         {goals.length > 0 ? (
//           goals.map((goal) => (
//             <Card key={goal.id} className="border-0 shadow-lg">
//               <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
//                 <CardTitle className="text-lg font-medium">
//                   {goal.title}
//                 </CardTitle>
//                 <Target className="h-5 w-5 text-gray-500" />
//               </CardHeader>
//               <CardContent>
//                 <p className="text-sm text-gray-600 mb-3">{goal.description}</p>
//                 <div className="flex items-center justify-between">
//                   <div className="text-sm font-medium">
//                     {goal.current_value} {goal.unit} / {goal.target_value} {goal.unit}
//                   </div>
//                   <div className="flex space-x-2">
//                     <Button variant="ghost" size="icon">
//                       <Edit className="h-4 w-4" />
//                     </Button>
//                     <Button variant="ghost" size="icon" onClick={() => handleDeleteGoal(goal.id)}>
//                       <Trash2 className="h-4 w-4 text-red-500" />
//                     </Button>
//                   </div>
//                 </div>
//                 <Progress value={(goal.current_value / goal.target_value) * 100} className="h-2 mt-3" />
//                 <p className="text-xs text-gray-500 mt-2">
//                   Deadline: {new Date(goal.deadline).toLocaleDateString()}
//                 </p>
//               </CardContent>
//             </Card>
//           ))
//         ) : (
//           <div className="col-span-full text-center py-12">
//             <Target className="h-16 w-16 text-gray-300 mx-auto mb-4" />
//             <p className="text-gray-500 text-lg">No goals set yet. Click "Set New Goal" to get started!</p>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }