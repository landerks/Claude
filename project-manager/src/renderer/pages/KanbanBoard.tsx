import { useState, useMemo } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  closestCorners,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import KanbanColumn from '../components/KanbanColumn';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import { useStore } from '../store';
import type { Task, TaskStatus } from '@shared/types';

const columns: { id: TaskStatus; title: string }[] = [
  { id: 'todo', title: 'To Do' },
  { id: 'in_progress', title: 'In Progress' },
  { id: 'done', title: 'Done' },
];

export default function KanbanBoard() {
  const { tasks, projects, currentProjectId, updateTask } = useStore();
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const currentProject = projects.find(p => p.id === currentProjectId);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const tasksByColumn = useMemo(() => {
    return columns.reduce((acc, col) => {
      acc[col.id] = tasks
        .filter(t => t.status === col.id)
        .sort((a, b) => a.position - b.position);
      return acc;
    }, {} as Record<TaskStatus, Task[]>);
  }, [tasks]);

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find(t => t.id === event.active.id);
    if (task) {
      setActiveTask(task);
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeTask = tasks.find(t => t.id === activeId);
    if (!activeTask) return;

    // Check if dropping over a column
    const overColumn = columns.find(c => c.id === overId);
    if (overColumn && activeTask.status !== overColumn.id) {
      // Move to new column
      updateTask(activeId, { status: overColumn.id });
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    if (activeId === overId) return;

    const activeTask = tasks.find(t => t.id === activeId);
    const overTask = tasks.find(t => t.id === overId);

    if (!activeTask) return;

    // Determine target column
    const targetColumn = overTask ? overTask.status : (overId as TaskStatus);
    const targetTasks = tasksByColumn[targetColumn] || [];

    if (overTask) {
      // Dropping on another task - insert at that position
      const oldIndex = targetTasks.findIndex(t => t.id === activeId);
      const newIndex = targetTasks.findIndex(t => t.id === overId);

      if (oldIndex !== -1) {
        // Same column reorder
        const reordered = arrayMove(targetTasks, oldIndex, newIndex);
        reordered.forEach((task, index) => {
          updateTask(task.id, { position: index });
        });
      } else {
        // Different column
        updateTask(activeId, { status: targetColumn, position: newIndex });
      }
    }
  };

  const handleTaskClick = (task: Task) => {
    setSelectedTask(task);
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b bg-white">
        <div className="flex items-center gap-3">
          {currentProject && (
            <>
              <span
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: currentProject.color }}
              />
              <h2 className="text-xl font-semibold text-slate-800">{currentProject.name}</h2>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <span>{tasks.length} tasks</span>
        </div>
      </header>

      {/* Board */}
      <div className="flex-1 overflow-x-auto p-6">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-4 h-full">
            {columns.map((column) => (
              <KanbanColumn
                key={column.id}
                id={column.id}
                title={column.title}
                tasks={tasksByColumn[column.id] || []}
                onTaskClick={handleTaskClick}
              />
            ))}
          </div>

          <DragOverlay>
            {activeTask && (
              <div className="rotate-3">
                <TaskCard task={activeTask} onClick={() => {}} />
              </div>
            )}
          </DragOverlay>
        </DndContext>
      </div>

      {/* Task Modal */}
      {selectedTask && (
        <TaskModal
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
        />
      )}
    </div>
  );
}
