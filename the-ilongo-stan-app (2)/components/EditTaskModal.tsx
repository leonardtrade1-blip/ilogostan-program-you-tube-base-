import React, { useState } from 'react';
import { Task } from '../types';

interface EditTaskModalProps {
  task: Task;
  onClose: () => void;
  onConfirm: (taskId: string, newText: string) => void;
}

const EditTaskModal: React.FC<EditTaskModalProps> = ({ task, onClose, onConfirm }) => {
  const [text, setText] = useState(task.text);
  const [error, setError] = useState('');

  const handleSubmit = () => {
    if (!text.trim()) {
      setError('Task description cannot be empty.');
      return;
    }
    onConfirm(task.id, text.trim());
  };

  return (
    <div className="fixed inset-0 bg-brand-dark/50 backdrop-blur-md flex items-center justify-center z-50">
      <div className="w-full max-w-lg p-8 rounded-xl panel-glass sparkle-effect">
        <h2 className="text-3xl font-bold text-brand-gold font-serif mb-6 text-glow-gold">Edit Task</h2>
        
        <div className="space-y-4">
            <div>
                <label className="text-sm font-bold text-gray-400 block mb-2 tracking-wider">Task Description</label>
                <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="w-full px-4 py-3 bg-brand-gray/70 border border-white/10 rounded-md transition-all duration-300 input-glow min-h-[120px]"
                    autoFocus
                />
            </div>
        </div>
        
        {error && <p className="text-sm text-red-400 mt-4 text-center">{error}</p>}

        <div className="mt-8 flex justify-end space-x-4">
          <button onClick={onClose} className="py-2 px-6 border-2 border-gray-600 text-gray-300 font-bold rounded-full hover:bg-gray-700 hover:border-gray-500 transition-all duration-300">
            Cancel
          </button>
          <button onClick={handleSubmit} className="py-2 px-6 font-bold rounded-full holographic-button">
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditTaskModal;