
import React, { useState } from 'react';
import { LodgeData, User, Task, TaskStatus, AccountType } from '../types';
import { DeleteIcon } from './Icons';
import ConfirmationModal from './ConfirmationModal';
import AnimatedListItem from './shared/AnimatedListItem';
import { useLanguage } from '../contexts/LanguageContext';

interface TaskAssignmentProps {
  lodgeData: LodgeData;
  setLodgeData: (updateFn: (prevLodgeData: LodgeData) => LodgeData) => void;
  currentUser: User;
  lodgeUsers: User[];
}

const TaskAssignment: React.FC<TaskAssignmentProps> = ({ lodgeData, setLodgeData, currentUser, lodgeUsers }) => {
  const { t } = useLanguage();
  const [taskText, setTaskText] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: '', message: '', onConfirm: () => {} });

  const employees = lodgeUsers.filter(u => u.type === AccountType.Employee && u.verified);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskText.trim() || !assigneeId) return;

    const assignee = employees.find(e => e.id === assigneeId);
    if (!assignee) return;

    const newTask: Task = {
      id: `task-${Date.now()}`,
      text: taskText.trim(),
      assigneeId,
      assigneeName: assignee.displayName || assignee.name,
      status: TaskStatus.Pending,
      createdAt: new Date().toISOString(),
      createdById: currentUser.id,
      createdByName: currentUser.displayName || currentUser.name,
    };

    setLodgeData(prev => ({
      ...prev,
      tasks: [...prev.tasks, newTask]
    }));

    setTaskText('');
    setAssigneeId('');
  };

  const handleDeleteTask = (taskId: string) => {
    setConfirmModal({
        isOpen: true,
        title: t('delete'),
        message: t('delete_task_confirm'),
        onConfirm: () => {
            setLodgeData(prev => ({
                ...prev,
                tasks: prev.tasks.filter(t => t.id !== taskId)
            }));
        }
    });
  };
  
  return (
    <div className="space-y-6">
      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal(prev => ({...prev, isOpen: false}))}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
      >
        <p>{confirmModal.message}</p>
      </ConfirmationModal>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <form onSubmit={handleAddTask} className="p-6 rounded-lg panel-glass space-y-4">
          <h4 className="text-xl font-semibold text-brand-cyan text-glow-cyan">{t('assign_new_task')}</h4>
          <div>
            <label className="text-sm font-bold text-gray-400 block mb-2">{t('task_description')}</label>
            <textarea
              value={taskText}
              onChange={e => setTaskText(e.target.value)}
              className="w-full h-24 px-3 py-2 rounded-md input-glow"
              required
              placeholder="e.g., 'Clean the lobby windows'"
            />
          </div>
          <div>
            <label className="text-sm font-bold text-gray-400 block mb-2">{t('assign_to')}</label>
            <select
              value={assigneeId}
              onChange={e => setAssigneeId(e.target.value)}
              className="w-full px-3 py-2 rounded-md input-glow"
              required
            >
              <option value="" disabled>Select an employee</option>
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>{emp.displayName || emp.name}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="w-full py-2 px-4 font-bold rounded-md holographic-button">{t('add')}</button>
        </form>
        <div className="p-6 rounded-lg panel-glass">
          <h4 className="text-xl font-semibold text-brand-cyan text-glow-cyan mb-4">{t('all_pending_tasks')} ({lodgeData.tasks.filter(t => t.status === TaskStatus.Pending).length})</h4>
          <div className="max-h-80 overflow-y-auto space-y-3">
            {lodgeData.tasks.length > 0 ? (
                lodgeData.tasks.map((task, index) => (
                    <AnimatedListItem key={task.id} index={index}>
                        <div className={`p-3 bg-brand-dark/40 rounded-lg flex justify-between items-center ${task.status === TaskStatus.Completed ? 'opacity-50' : ''}`}>
                            <div>
                                <p className={`font-semibold ${task.status === TaskStatus.Completed ? 'line-through text-gray-500' : 'text-white'}`}>{task.text}</p>
                                <p className="text-xs text-gray-400">To: {task.assigneeName} - <span className={`font-bold ${task.status === TaskStatus.Pending ? 'text-amber-400' : 'text-green-400'}`}>{task.status}</span></p>
                            </div>
                            <button onClick={() => handleDeleteTask(task.id)} className="text-gray-400 hover:text-red-400 transition-colors"><DeleteIcon /></button>
                        </div>
                    </AnimatedListItem>
                ))
            ) : (
                <p className="text-center text-gray-500 py-10">{t('no_tasks_assigned')}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaskAssignment;
