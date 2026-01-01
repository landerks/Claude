import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import TaskCard from './TaskCard';
import type { Task, TaskStatus } from '@shared/types';
import { useState } from 'react';
import { useStore } from '../store';

interface KanbanColumnProps {
  id: TaskStatus;
  title: string;
  tasks: Task[];
  onTaskClick: (task: Task) => void;
}

const columnColors: Record<TaskStatus, string> = {
  todo: 'bg-slate-500',
  in_progress: 'bg-blue-500',
  done: 'bg-green-500',
};

export default function KanbanColumn({ id, title, tasks, onTaskClick }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const { createTask } = useStore();
  const [isAdding, setIsAdding] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const handleAddTask = async () => {
    if (newTaskTitle.trim()) {
      await createTask(newTaskTitle.trim(), id);
      setNewTaskTitle('');
      setIsAdding(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAddTask();
    } else if (e.key === 'Escape') {
      setIsAdding(false);
      setNewTaskTitle('');
    }
  };

  return (
    <div className="flex-shrink-0 w-80 flex flex-col bg-slate-100 rounded-lg">
      {/* Column Header */}
      <div className="flex items-center justify-between p-3 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <span className={`w-3 h-3 rounded-full ${columnColors[id]}`} />
          <h3 className="font-semibold text-slate-700">{title}</h3>
          <span className="text-sm text-slate-500 bg-slate-200 px-2 py-0.5 rounded-full">
            {tasks.length}
          </span>
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className="p-1 hover:bg-slate-200 rounded text-slate-500 hover:text-slate-700"
          title="Add task"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>
      </div>

      {/* Tasks Container */}
      <div
        ref={setNodeRef}
        className={`flex-1 overflow-y-auto p-2 space-y-2 min-h-[200px] transition-colors ${
          isOver ? 'bg-slate-200' : ''
        }`}
      >
        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} onClick={() => onTaskClick(task)} />
          ))}
        </SortableContext>

        {/* Add Task Form */}
        {isAdding && (
          <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-2">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={() => {
                if (!newTaskTitle.trim()) {
                  setIsAdding(false);
                }
              }}
              placeholder="Enter task title..."
              className="w-full px-2 py-1 border border-slate-200 rounded text-sm focus:outline-none focus:border-primary-500"
              autoFocus
            />
            <div className="flex gap-2 mt-2">
              <button
                onClick={handleAddTask}
                className="px-3 py-1 bg-primary-500 text-white text-sm rounded hover:bg-primary-600"
              >
                Add
              </button>
              <button
                onClick={() => {
                  setIsAdding(false);
                  setNewTaskTitle('');
                }}
                className="px-3 py-1 text-slate-500 text-sm hover:text-slate-700"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {tasks.length === 0 && !isAdding && (
          <div className="text-center py-8 text-slate-400 text-sm">
            No tasks
          </div>
        )}
      </div>
    </div>
  );
}
