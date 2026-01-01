import { v4 as uuidv4 } from 'uuid';
import type {
  Project,
  Task,
  Milestone,
  TimeEntry,
  Comment,
  Attachment,
  TaskStatus,
  TaskPriority,
} from '@shared/types';

declare global {
  interface Window {
    electronAPI: {
      dbQuery: (sql: string, params?: unknown[]) => Promise<{ success: boolean; data?: unknown; error?: string }>;
      openFileDialog: () => Promise<{ canceled: boolean; filePaths: string[] }>;
    };
  }
}

async function query<T>(sql: string, params?: unknown[]): Promise<T[]> {
  const result = await window.electronAPI.dbQuery(sql, params);
  if (!result.success) {
    throw new Error(result.error);
  }
  return result.data as T[];
}

async function execute(sql: string, params?: unknown[]): Promise<void> {
  const result = await window.electronAPI.dbQuery(sql, params);
  if (!result.success) {
    throw new Error(result.error);
  }
}

// Projects
export async function getProjects(): Promise<Project[]> {
  const rows = await query<{
    id: string;
    name: string;
    description: string;
    color: string;
    created_at: string;
    updated_at: string;
    archived: number;
  }>('SELECT * FROM projects WHERE archived = 0 ORDER BY created_at DESC');

  return rows.map(row => ({
    id: row.id,
    name: row.name,
    description: row.description,
    color: row.color,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    archived: row.archived === 1,
  }));
}

export async function createProject(name: string, description = '', color = '#3b82f6'): Promise<Project> {
  const id = uuidv4();
  const now = new Date().toISOString();
  await execute(
    'INSERT INTO projects (id, name, description, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [id, name, description, color, now, now]
  );
  return { id, name, description, color, createdAt: now, updatedAt: now, archived: false };
}

export async function updateProject(id: string, updates: Partial<Pick<Project, 'name' | 'description' | 'color'>>): Promise<void> {
  const setClauses: string[] = [];
  const params: unknown[] = [];

  if (updates.name !== undefined) {
    setClauses.push('name = ?');
    params.push(updates.name);
  }
  if (updates.description !== undefined) {
    setClauses.push('description = ?');
    params.push(updates.description);
  }
  if (updates.color !== undefined) {
    setClauses.push('color = ?');
    params.push(updates.color);
  }

  setClauses.push('updated_at = ?');
  params.push(new Date().toISOString());
  params.push(id);

  await execute(`UPDATE projects SET ${setClauses.join(', ')} WHERE id = ?`, params);
}

export async function archiveProject(id: string): Promise<void> {
  await execute('UPDATE projects SET archived = 1, updated_at = ? WHERE id = ?', [new Date().toISOString(), id]);
}

// Tasks
export async function getTasks(projectId: string): Promise<Task[]> {
  const rows = await query<{
    id: string;
    project_id: string;
    milestone_id: string | null;
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    due_date: string | null;
    labels: string;
    position: number;
    created_at: string;
    updated_at: string;
  }>('SELECT * FROM tasks WHERE project_id = ? ORDER BY position ASC', [projectId]);

  return rows.map(row => ({
    id: row.id,
    projectId: row.project_id,
    milestoneId: row.milestone_id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date,
    labels: JSON.parse(row.labels),
    position: row.position,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function createTask(
  projectId: string,
  title: string,
  status: TaskStatus = 'todo'
): Promise<Task> {
  const id = uuidv4();
  const now = new Date().toISOString();

  // Get max position for this status
  const rows = await query<{ max_pos: number | null }>(
    'SELECT MAX(position) as max_pos FROM tasks WHERE project_id = ? AND status = ?',
    [projectId, status]
  );
  const position = (rows[0]?.max_pos ?? -1) + 1;

  await execute(
    `INSERT INTO tasks (id, project_id, title, status, position, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, projectId, title, status, position, now, now]
  );

  return {
    id,
    projectId,
    milestoneId: null,
    title,
    description: '',
    status,
    priority: 'medium',
    dueDate: null,
    labels: [],
    position,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateTask(id: string, updates: Partial<Task>): Promise<void> {
  const setClauses: string[] = [];
  const params: unknown[] = [];

  if (updates.title !== undefined) {
    setClauses.push('title = ?');
    params.push(updates.title);
  }
  if (updates.description !== undefined) {
    setClauses.push('description = ?');
    params.push(updates.description);
  }
  if (updates.status !== undefined) {
    setClauses.push('status = ?');
    params.push(updates.status);
  }
  if (updates.priority !== undefined) {
    setClauses.push('priority = ?');
    params.push(updates.priority);
  }
  if (updates.dueDate !== undefined) {
    setClauses.push('due_date = ?');
    params.push(updates.dueDate);
  }
  if (updates.milestoneId !== undefined) {
    setClauses.push('milestone_id = ?');
    params.push(updates.milestoneId);
  }
  if (updates.labels !== undefined) {
    setClauses.push('labels = ?');
    params.push(JSON.stringify(updates.labels));
  }
  if (updates.position !== undefined) {
    setClauses.push('position = ?');
    params.push(updates.position);
  }

  setClauses.push('updated_at = ?');
  params.push(new Date().toISOString());
  params.push(id);

  await execute(`UPDATE tasks SET ${setClauses.join(', ')} WHERE id = ?`, params);
}

export async function deleteTask(id: string): Promise<void> {
  await execute('DELETE FROM tasks WHERE id = ?', [id]);
}

// Milestones
export async function getMilestones(projectId: string): Promise<Milestone[]> {
  const rows = await query<{
    id: string;
    project_id: string;
    name: string;
    description: string;
    due_date: string | null;
    created_at: string;
    updated_at: string;
  }>('SELECT * FROM milestones WHERE project_id = ? ORDER BY due_date ASC', [projectId]);

  return rows.map(row => ({
    id: row.id,
    projectId: row.project_id,
    name: row.name,
    description: row.description,
    dueDate: row.due_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function createMilestone(projectId: string, name: string, dueDate?: string): Promise<Milestone> {
  const id = uuidv4();
  const now = new Date().toISOString();
  await execute(
    'INSERT INTO milestones (id, project_id, name, due_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [id, projectId, name, dueDate || null, now, now]
  );
  return { id, projectId, name, description: '', dueDate: dueDate || null, createdAt: now, updatedAt: now };
}

export async function updateMilestone(id: string, updates: Partial<Pick<Milestone, 'name' | 'description' | 'dueDate'>>): Promise<void> {
  const setClauses: string[] = [];
  const params: unknown[] = [];

  if (updates.name !== undefined) {
    setClauses.push('name = ?');
    params.push(updates.name);
  }
  if (updates.description !== undefined) {
    setClauses.push('description = ?');
    params.push(updates.description);
  }
  if (updates.dueDate !== undefined) {
    setClauses.push('due_date = ?');
    params.push(updates.dueDate);
  }

  setClauses.push('updated_at = ?');
  params.push(new Date().toISOString());
  params.push(id);

  await execute(`UPDATE milestones SET ${setClauses.join(', ')} WHERE id = ?`, params);
}

export async function deleteMilestone(id: string): Promise<void> {
  await execute('DELETE FROM milestones WHERE id = ?', [id]);
}

// Time Entries
export async function getTimeEntries(taskId: string): Promise<TimeEntry[]> {
  const rows = await query<{
    id: string;
    task_id: string;
    start_time: string;
    end_time: string | null;
    duration: number;
    description: string;
    created_at: string;
  }>('SELECT * FROM time_entries WHERE task_id = ? ORDER BY start_time DESC', [taskId]);

  return rows.map(row => ({
    id: row.id,
    taskId: row.task_id,
    startTime: row.start_time,
    endTime: row.end_time,
    duration: row.duration,
    description: row.description,
    createdAt: row.created_at,
  }));
}

export async function startTimeEntry(taskId: string): Promise<TimeEntry> {
  const id = uuidv4();
  const now = new Date().toISOString();
  await execute(
    'INSERT INTO time_entries (id, task_id, start_time, created_at) VALUES (?, ?, ?, ?)',
    [id, taskId, now, now]
  );
  return { id, taskId, startTime: now, endTime: null, duration: 0, description: '', createdAt: now };
}

export async function stopTimeEntry(id: string): Promise<void> {
  const now = new Date();
  const rows = await query<{ start_time: string }>('SELECT start_time FROM time_entries WHERE id = ?', [id]);
  if (rows.length === 0) return;

  const startTime = new Date(rows[0].start_time);
  const duration = Math.floor((now.getTime() - startTime.getTime()) / 1000);

  await execute(
    'UPDATE time_entries SET end_time = ?, duration = ? WHERE id = ?',
    [now.toISOString(), duration, id]
  );
}

export async function deleteTimeEntry(id: string): Promise<void> {
  await execute('DELETE FROM time_entries WHERE id = ?', [id]);
}

// Comments
export async function getComments(taskId: string): Promise<Comment[]> {
  const rows = await query<{
    id: string;
    task_id: string;
    content: string;
    created_at: string;
    updated_at: string;
  }>('SELECT * FROM comments WHERE task_id = ? ORDER BY created_at ASC', [taskId]);

  return rows.map(row => ({
    id: row.id,
    taskId: row.task_id,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function createComment(taskId: string, content: string): Promise<Comment> {
  const id = uuidv4();
  const now = new Date().toISOString();
  await execute(
    'INSERT INTO comments (id, task_id, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    [id, taskId, content, now, now]
  );
  return { id, taskId, content, createdAt: now, updatedAt: now };
}

export async function updateComment(id: string, content: string): Promise<void> {
  await execute('UPDATE comments SET content = ?, updated_at = ? WHERE id = ?', [content, new Date().toISOString(), id]);
}

export async function deleteComment(id: string): Promise<void> {
  await execute('DELETE FROM comments WHERE id = ?', [id]);
}

// Attachments
export async function getAttachments(taskId: string): Promise<Attachment[]> {
  const rows = await query<{
    id: string;
    task_id: string;
    file_name: string;
    file_path: string;
    file_size: number;
    mime_type: string;
    created_at: string;
  }>('SELECT * FROM attachments WHERE task_id = ? ORDER BY created_at DESC', [taskId]);

  return rows.map(row => ({
    id: row.id,
    taskId: row.task_id,
    fileName: row.file_name,
    filePath: row.file_path,
    fileSize: row.file_size,
    mimeType: row.mime_type,
    createdAt: row.created_at,
  }));
}

export async function createAttachment(
  taskId: string,
  fileName: string,
  filePath: string,
  fileSize: number,
  mimeType: string
): Promise<Attachment> {
  const id = uuidv4();
  const now = new Date().toISOString();
  await execute(
    'INSERT INTO attachments (id, task_id, file_name, file_path, file_size, mime_type, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, taskId, fileName, filePath, fileSize, mimeType, now]
  );
  return { id, taskId, fileName, filePath, fileSize, mimeType, createdAt: now };
}

export async function deleteAttachment(id: string): Promise<void> {
  await execute('DELETE FROM attachments WHERE id = ?', [id]);
}
