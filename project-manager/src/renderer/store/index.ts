import { create } from 'zustand';
import type { Project, Task, Milestone, TimeEntry, Comment, Attachment, TaskStatus } from '@shared/types';
import * as api from '../db/api';

interface Store {
  // State
  projects: Project[];
  currentProjectId: string | null;
  tasks: Task[];
  milestones: Milestone[];
  timeEntries: Record<string, TimeEntry[]>;
  comments: Record<string, Comment[]>;
  attachments: Record<string, Attachment[]>;
  activeTimerId: string | null;
  selectedTaskId: string | null;
  isLoading: boolean;

  // Project actions
  loadProjects: () => Promise<void>;
  createProject: (name: string, description?: string, color?: string) => Promise<void>;
  updateProject: (id: string, updates: Partial<Pick<Project, 'name' | 'description' | 'color'>>) => Promise<void>;
  archiveProject: (id: string) => Promise<void>;
  setCurrentProject: (id: string | null) => void;

  // Task actions
  loadTasks: (projectId: string) => Promise<void>;
  createTask: (title: string, status?: TaskStatus) => Promise<void>;
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  moveTask: (taskId: string, newStatus: TaskStatus, newPosition: number) => Promise<void>;
  setSelectedTask: (id: string | null) => void;

  // Milestone actions
  loadMilestones: (projectId: string) => Promise<void>;
  createMilestone: (name: string, dueDate?: string) => Promise<void>;
  updateMilestone: (id: string, updates: Partial<Pick<Milestone, 'name' | 'description' | 'dueDate'>>) => Promise<void>;
  deleteMilestone: (id: string) => Promise<void>;

  // Time tracking actions
  loadTimeEntries: (taskId: string) => Promise<void>;
  startTimer: (taskId: string) => Promise<void>;
  stopTimer: () => Promise<void>;

  // Comment actions
  loadComments: (taskId: string) => Promise<void>;
  createComment: (taskId: string, content: string) => Promise<void>;
  deleteComment: (id: string, taskId: string) => Promise<void>;

  // Attachment actions
  loadAttachments: (taskId: string) => Promise<void>;
  addAttachment: (taskId: string, filePath: string, fileName: string, fileSize: number, mimeType: string) => Promise<void>;
  deleteAttachment: (id: string, taskId: string) => Promise<void>;
}

export const useStore = create<Store>((set, get) => ({
  // Initial state
  projects: [],
  currentProjectId: null,
  tasks: [],
  milestones: [],
  timeEntries: {},
  comments: {},
  attachments: {},
  activeTimerId: null,
  selectedTaskId: null,
  isLoading: false,

  // Project actions
  loadProjects: async () => {
    set({ isLoading: true });
    try {
      const projects = await api.getProjects();
      set({ projects });
    } finally {
      set({ isLoading: false });
    }
  },

  createProject: async (name, description, color) => {
    const project = await api.createProject(name, description, color);
    set(state => ({ projects: [project, ...state.projects] }));
  },

  updateProject: async (id, updates) => {
    await api.updateProject(id, updates);
    set(state => ({
      projects: state.projects.map(p => (p.id === id ? { ...p, ...updates } : p)),
    }));
  },

  archiveProject: async (id) => {
    await api.archiveProject(id);
    set(state => ({
      projects: state.projects.filter(p => p.id !== id),
      currentProjectId: state.currentProjectId === id ? null : state.currentProjectId,
    }));
  },

  setCurrentProject: (id) => {
    set({ currentProjectId: id, tasks: [], milestones: [], selectedTaskId: null });
    if (id) {
      get().loadTasks(id);
      get().loadMilestones(id);
    }
  },

  // Task actions
  loadTasks: async (projectId) => {
    const tasks = await api.getTasks(projectId);
    set({ tasks });
  },

  createTask: async (title, status = 'todo') => {
    const { currentProjectId } = get();
    if (!currentProjectId) return;
    const task = await api.createTask(currentProjectId, title, status);
    set(state => ({ tasks: [...state.tasks, task] }));
  },

  updateTask: async (id, updates) => {
    await api.updateTask(id, updates);
    set(state => ({
      tasks: state.tasks.map(t => (t.id === id ? { ...t, ...updates } : t)),
    }));
  },

  deleteTask: async (id) => {
    await api.deleteTask(id);
    set(state => ({
      tasks: state.tasks.filter(t => t.id !== id),
      selectedTaskId: state.selectedTaskId === id ? null : state.selectedTaskId,
    }));
  },

  moveTask: async (taskId, newStatus, newPosition) => {
    const { tasks } = get();
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    // Update positions for all affected tasks
    const sameLaneTasks = tasks
      .filter(t => t.status === newStatus && t.id !== taskId)
      .sort((a, b) => a.position - b.position);

    // Insert at new position
    sameLaneTasks.splice(newPosition, 0, { ...task, status: newStatus });

    // Update positions
    const updates = sameLaneTasks.map((t, index) => ({
      id: t.id,
      position: index,
      status: newStatus,
    }));

    // Apply updates
    for (const update of updates) {
      await api.updateTask(update.id, { position: update.position, status: update.status });
    }

    set(state => ({
      tasks: state.tasks.map(t => {
        const update = updates.find(u => u.id === t.id);
        return update ? { ...t, ...update } : t;
      }),
    }));
  },

  setSelectedTask: (id) => set({ selectedTaskId: id }),

  // Milestone actions
  loadMilestones: async (projectId) => {
    const milestones = await api.getMilestones(projectId);
    set({ milestones });
  },

  createMilestone: async (name, dueDate) => {
    const { currentProjectId } = get();
    if (!currentProjectId) return;
    const milestone = await api.createMilestone(currentProjectId, name, dueDate);
    set(state => ({ milestones: [...state.milestones, milestone] }));
  },

  updateMilestone: async (id, updates) => {
    await api.updateMilestone(id, updates);
    set(state => ({
      milestones: state.milestones.map(m => (m.id === id ? { ...m, ...updates } : m)),
    }));
  },

  deleteMilestone: async (id) => {
    await api.deleteMilestone(id);
    set(state => ({ milestones: state.milestones.filter(m => m.id !== id) }));
  },

  // Time tracking actions
  loadTimeEntries: async (taskId) => {
    const entries = await api.getTimeEntries(taskId);
    set(state => ({ timeEntries: { ...state.timeEntries, [taskId]: entries } }));
  },

  startTimer: async (taskId) => {
    const entry = await api.startTimeEntry(taskId);
    set(state => ({
      activeTimerId: entry.id,
      timeEntries: {
        ...state.timeEntries,
        [taskId]: [entry, ...(state.timeEntries[taskId] || [])],
      },
    }));
  },

  stopTimer: async () => {
    const { activeTimerId } = get();
    if (!activeTimerId) return;
    await api.stopTimeEntry(activeTimerId);
    set({ activeTimerId: null });
  },

  // Comment actions
  loadComments: async (taskId) => {
    const taskComments = await api.getComments(taskId);
    set(state => ({ comments: { ...state.comments, [taskId]: taskComments } }));
  },

  createComment: async (taskId, content) => {
    const comment = await api.createComment(taskId, content);
    set(state => ({
      comments: { ...state.comments, [taskId]: [...(state.comments[taskId] || []), comment] },
    }));
  },

  deleteComment: async (id, taskId) => {
    await api.deleteComment(id);
    set(state => ({
      comments: {
        ...state.comments,
        [taskId]: (state.comments[taskId] || []).filter(c => c.id !== id),
      },
    }));
  },

  // Attachment actions
  loadAttachments: async (taskId) => {
    const taskAttachments = await api.getAttachments(taskId);
    set(state => ({ attachments: { ...state.attachments, [taskId]: taskAttachments } }));
  },

  addAttachment: async (taskId, filePath, fileName, fileSize, mimeType) => {
    const attachment = await api.createAttachment(taskId, fileName, filePath, fileSize, mimeType);
    set(state => ({
      attachments: { ...state.attachments, [taskId]: [...(state.attachments[taskId] || []), attachment] },
    }));
  },

  deleteAttachment: async (id, taskId) => {
    await api.deleteAttachment(id);
    set(state => ({
      attachments: {
        ...state.attachments,
        [taskId]: (state.attachments[taskId] || []).filter(a => a.id !== id),
      },
    }));
  },
}));
