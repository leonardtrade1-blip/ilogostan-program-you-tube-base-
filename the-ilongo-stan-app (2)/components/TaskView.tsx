
import React, { useState } from 'react';
import { LodgeData, User, Task, TaskStatus } from '../types';
import EditTaskModal from './EditTaskModal';
import { EditIcon } from './Icons';
import { useLanguage } from '../contexts/LanguageContext';

interface TaskViewProps {
  lodgeData: LodgeData;
  setLodgeData: (updateFn: (prevLodgeData: LodgeData) => LodgeData) => void;
  currentUser: User;
}

const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
};

const TaskView: React.FC<TaskViewProps> = ({ lodgeData, setLodgeData, currentUser }) => {
    const { t } = useLanguage();
    const [editingTask, setEditingTask] = useState<Task | null>(null);

    const myTasks = lodgeData.tasks
        .filter(task => task.assigneeId === currentUser.id)
        .sort((a, b) => {
            if (a.status === b.status) {
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            }
            return a.status === TaskStatus.Pending ? -1 : 1;
        });

    const handleToggleTaskStatus = (taskId: string) => {
        setLodgeData(prev => ({
            ...prev,
            tasks: prev.tasks.map(task => {
                if (task.id === taskId) {
                    return {
                        ...task,
                        status: task.status === TaskStatus.Pending ? TaskStatus.Completed : TaskStatus.Pending,
                    };
                }
                return task;
            })
        }));
    };

    const handleUpdateTask = (taskId: string, newText: string) => {
      setLodgeData(prev => ({
        ...prev,
        tasks: prev.tasks.map(task =>
          task.id === taskId ? { ...task, text: newText } : task
        )
      }));
      setEditingTask(null);
    };
    
    return (
        <div className="space-y-6">
            {editingTask && (
                <EditTaskModal
                    task={editingTask}
                    onClose={() => setEditingTask(null)}
                    onConfirm={handleUpdateTask}
                />
            )}
            <h3 className="text-3xl font-bold text-brand-gold font-serif text-glow-gold">{t('my_tasks')}</h3>
            {myTasks.length > 0 ? (
                <div className="space-y-4">
                    {myTasks.map(task => (
                        <div key={task.id} className={`p-4 rounded-lg panel-glass flex items-center justify-between transition-all duration-300 ${task.status === TaskStatus.Completed ? 'opacity-60' : ''}`}>
                           <div className="flex items-center space-x-4">
                                <input
                                    type="checkbox"
                                    checked={task.status === TaskStatus.Completed}
                                    onChange={() => handleToggleTaskStatus(task.id)}
                                    className="h-6 w-6 rounded-md bg-brand-gray border-brand-cyan/50 text-brand-cyan focus:ring-brand-cyan/50 cursor-pointer flex-shrink-0"
                                />
                                <div>
                                    <p className={`text-lg font-semibold ${task.status === TaskStatus.Completed ? 'line-through text-gray-500' : 'text-gray-200'}`}>
                                        {task.text}
                                    </p>
                                    <p className="text-xs text-gray-400">{t('date')}: {formatDate(task.createdAt)}</p>
                                </div>
                           </div>
                           <div className="flex items-center space-x-4">
                               <button onClick={() => setEditingTask(task)} className="text-gray-400 hover:text-brand-cyan transition-colors" title="Edit Task">
                                   <EditIcon />
                               </button>
                               <span className={`px-3 py-1 text-sm font-bold rounded-full w-24 text-center ${task.status === TaskStatus.Completed ? 'bg-green-500/30 text-green-300' : 'bg-amber-500/30 text-amber-300'}`}>
                                    {task.status}
                               </span>
                           </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="text-center p-10 panel-glass rounded-lg">
                    <h2 className="text-2xl font-bold text-gray-400">{t('all_clear')}</h2>
                    <p className="mt-4 text-gray-500">{t('no_tasks_yours')}</p>
                </div>
            )}
        </div>
    );
};

export default TaskView;
