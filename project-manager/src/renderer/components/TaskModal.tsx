import { useState, useEffect } from 'react';
import { format, formatDistanceToNow } from 'date-fns';
import type { Task, TaskStatus, TaskPriority } from '@shared/types';
import { useStore } from '../store';

interface TaskModalProps {
  task: Task;
  onClose: () => void;
}

export default function TaskModal({ task, onClose }: TaskModalProps) {
  const {
    updateTask,
    deleteTask,
    milestones,
    comments,
    attachments,
    timeEntries,
    activeTimerId,
    loadComments,
    loadAttachments,
    loadTimeEntries,
    createComment,
    deleteComment,
    startTimer,
    stopTimer,
    addAttachment,
    deleteAttachment,
  } = useStore();

  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description);
  const [status, setStatus] = useState<TaskStatus>(task.status);
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [dueDate, setDueDate] = useState(task.dueDate || '');
  const [milestoneId, setMilestoneId] = useState(task.milestoneId || '');
  const [newComment, setNewComment] = useState('');

  const taskComments = comments[task.id] || [];
  const taskAttachments = attachments[task.id] || [];
  const taskTimeEntries = timeEntries[task.id] || [];
  const isTimerActive = activeTimerId !== null && taskTimeEntries.some(e => e.id === activeTimerId);

  useEffect(() => {
    loadComments(task.id);
    loadAttachments(task.id);
    loadTimeEntries(task.id);
  }, [task.id, loadComments, loadAttachments, loadTimeEntries]);

  const handleSave = async () => {
    await updateTask(task.id, {
      title,
      description,
      status,
      priority,
      dueDate: dueDate || null,
      milestoneId: milestoneId || null,
    });
    onClose();
  };

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this task?')) {
      await deleteTask(task.id);
      onClose();
    }
  };

  const handleAddComment = async () => {
    if (newComment.trim()) {
      await createComment(task.id, newComment.trim());
      setNewComment('');
    }
  };

  const handleToggleTimer = async () => {
    if (isTimerActive) {
      await stopTimer();
    } else {
      await startTimer(task.id);
    }
    await loadTimeEntries(task.id);
  };

  const handleFileSelect = async () => {
    const result = await window.electronAPI.openFileDialog();
    if (!result.canceled && result.filePaths.length > 0) {
      for (const filePath of result.filePaths) {
        const fileName = filePath.split('/').pop() || filePath.split('\\').pop() || 'file';
        await addAttachment(task.id, filePath, fileName, 0, 'application/octet-stream');
      }
      await loadAttachments(task.id);
    }
  };

  const totalTimeSpent = taskTimeEntries.reduce((acc, entry) => acc + entry.duration, 0);
  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="text-xl font-semibold text-slate-800 w-full border-none focus:outline-none focus:ring-2 focus:ring-primary-500 rounded px-2 py-1 -ml-2"
          />
          <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded ml-2">
            <svg className="w-6 h-6 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* Properties */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-primary-500"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-primary-500"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate ? format(new Date(dueDate), 'yyyy-MM-dd') : ''}
                onChange={(e) => setDueDate(e.target.value ? new Date(e.target.value).toISOString() : '')}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">Milestone</label>
              <select
                value={milestoneId}
                onChange={(e) => setMilestoneId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-primary-500"
              >
                <option value="">No milestone</option>
                {milestones.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="Add a description..."
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-primary-500 resize-none"
            />
          </div>

          {/* Time Tracking */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-slate-600">Time Tracking</label>
              <span className="text-sm text-slate-500">
                Total: {formatDuration(totalTimeSpent)}
              </span>
            </div>
            <button
              onClick={handleToggleTimer}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium ${
                isTimerActive
                  ? 'bg-red-500 text-white hover:bg-red-600'
                  : 'bg-green-500 text-white hover:bg-green-600'
              }`}
            >
              {isTimerActive ? (
                <>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <rect x="6" y="4" width="4" height="16" />
                    <rect x="14" y="4" width="4" height="16" />
                  </svg>
                  Stop Timer
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  Start Timer
                </>
              )}
            </button>
            {taskTimeEntries.length > 0 && (
              <div className="mt-2 space-y-1">
                {taskTimeEntries.slice(0, 5).map((entry) => (
                  <div key={entry.id} className="text-sm text-slate-500 flex justify-between">
                    <span>{format(new Date(entry.startTime), 'MMM d, HH:mm')}</span>
                    <span>{entry.duration > 0 ? formatDuration(entry.duration) : 'Running...'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Attachments */}
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-2">Attachments</label>
            <button
              onClick={handleFileSelect}
              className="flex items-center gap-2 px-3 py-2 border border-dashed border-slate-300 rounded-lg text-sm text-slate-500 hover:border-primary-500 hover:text-primary-500"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
              Add attachment
            </button>
            {taskAttachments.length > 0 && (
              <div className="mt-2 space-y-1">
                {taskAttachments.map((att) => (
                  <div key={att.id} className="flex items-center justify-between py-1 px-2 bg-slate-50 rounded">
                    <span className="text-sm text-slate-600 truncate">{att.fileName}</span>
                    <button
                      onClick={() => deleteAttachment(att.id, task.id)}
                      className="text-slate-400 hover:text-red-500"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Comments */}
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-2">
              Comments ({taskComments.length})
            </label>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                placeholder="Add a comment..."
                className="flex-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-primary-500"
              />
              <button
                onClick={handleAddComment}
                className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600"
              >
                Post
              </button>
            </div>
            <div className="space-y-3">
              {taskComments.map((comment) => (
                <div key={comment.id} className="bg-slate-50 rounded-lg p-3">
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-xs text-slate-400">
                      {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                    </span>
                    <button
                      onClick={() => deleteComment(comment.id, task.id)}
                      className="text-slate-400 hover:text-red-500"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-sm text-slate-700">{comment.content}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-between p-4 border-t bg-slate-50">
          <button
            onClick={handleDelete}
            className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg"
          >
            Delete Task
          </button>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600"
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
