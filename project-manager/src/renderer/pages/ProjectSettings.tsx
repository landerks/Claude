import { useState } from 'react';
import { format } from 'date-fns';
import { useStore } from '../store';

const colorOptions = [
  '#3b82f6', // blue
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#84cc16', // lime
];

export default function ProjectSettings() {
  const {
    projects,
    currentProjectId,
    milestones,
    tasks,
    updateProject,
    archiveProject,
    createMilestone,
    deleteMilestone,
    setCurrentProject,
  } = useStore();

  const project = projects.find(p => p.id === currentProjectId);
  const [name, setName] = useState(project?.name || '');
  const [description, setDescription] = useState(project?.description || '');
  const [color, setColor] = useState(project?.color || '#3b82f6');
  const [newMilestoneName, setNewMilestoneName] = useState('');
  const [newMilestoneDue, setNewMilestoneDue] = useState('');

  if (!project) return null;

  const handleSave = async () => {
    await updateProject(project.id, { name, description, color });
  };

  const handleArchive = async () => {
    if (confirm('Are you sure you want to archive this project? It will be hidden from the sidebar.')) {
      await archiveProject(project.id);
      setCurrentProject(null);
    }
  };

  const handleAddMilestone = async () => {
    if (newMilestoneName.trim()) {
      await createMilestone(
        newMilestoneName.trim(),
        newMilestoneDue ? new Date(newMilestoneDue).toISOString() : undefined
      );
      setNewMilestoneName('');
      setNewMilestoneDue('');
    }
  };

  const getMilestoneProgress = (milestoneId: string) => {
    const milestoneTasks = tasks.filter(t => t.milestoneId === milestoneId);
    if (milestoneTasks.length === 0) return 0;
    const done = milestoneTasks.filter(t => t.status === 'done').length;
    return Math.round((done / milestoneTasks.length) * 100);
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-2xl mx-auto p-6 space-y-8">
        <h2 className="text-2xl font-semibold text-slate-800">Project Settings</h2>

        {/* Basic Info */}
        <section className="bg-white rounded-lg shadow-sm border p-6 space-y-4">
          <h3 className="text-lg font-medium text-slate-700">Basic Information</h3>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Project Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-primary-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-primary-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600 mb-2">Color</label>
            <div className="flex gap-2">
              {colorOptions.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full ${
                    color === c ? 'ring-2 ring-offset-2 ring-primary-500' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <button
            onClick={handleSave}
            className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600"
          >
            Save Changes
          </button>
        </section>

        {/* Milestones */}
        <section className="bg-white rounded-lg shadow-sm border p-6 space-y-4">
          <h3 className="text-lg font-medium text-slate-700">Milestones</h3>

          <div className="flex gap-2">
            <input
              type="text"
              value={newMilestoneName}
              onChange={(e) => setNewMilestoneName(e.target.value)}
              placeholder="Milestone name..."
              className="flex-1 px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-primary-500"
            />
            <input
              type="date"
              value={newMilestoneDue}
              onChange={(e) => setNewMilestoneDue(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-primary-500"
            />
            <button
              onClick={handleAddMilestone}
              className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600"
            >
              Add
            </button>
          </div>

          <div className="space-y-3">
            {milestones.length === 0 ? (
              <p className="text-slate-500 text-sm">No milestones yet</p>
            ) : (
              milestones.map((milestone) => {
                const progress = getMilestoneProgress(milestone.id);
                return (
                  <div key={milestone.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-slate-700">{milestone.name}</h4>
                      <button
                        onClick={() => deleteMilestone(milestone.id)}
                        className="text-slate-400 hover:text-red-500"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                    {milestone.dueDate && (
                      <p className="text-sm text-slate-500 mb-2">
                        Due: {format(new Date(milestone.dueDate), 'MMM d, yyyy')}
                      </p>
                    )}
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-slate-200 rounded-full h-2">
                        <div
                          className="bg-primary-500 rounded-full h-2 transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <span className="text-sm text-slate-500">{progress}%</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Danger Zone */}
        <section className="bg-white rounded-lg shadow-sm border border-red-200 p-6">
          <h3 className="text-lg font-medium text-red-600 mb-4">Danger Zone</h3>
          <button
            onClick={handleArchive}
            className="px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50"
          >
            Archive Project
          </button>
          <p className="text-sm text-slate-500 mt-2">
            Archived projects are hidden from the sidebar but can be restored later.
          </p>
        </section>
      </div>
    </div>
  );
}
