import { useEffect, useState } from 'react';
import Sidebar from './components/Sidebar';
import KanbanBoard from './pages/KanbanBoard';
import ProjectSettings from './pages/ProjectSettings';
import { useStore } from './store';

type View = 'board' | 'settings';

export default function App() {
  const { loadProjects, currentProjectId } = useStore();
  const [view, setView] = useState<View>('board');

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  return (
    <div className="flex h-screen w-screen bg-slate-50">
      <Sidebar onViewChange={setView} currentView={view} />
      <main className="flex-1 overflow-hidden">
        {!currentProjectId ? (
          <div className="flex items-center justify-center h-full text-slate-500">
            <div className="text-center">
              <h2 className="text-2xl font-semibold mb-2">No Project Selected</h2>
              <p>Create a new project or select one from the sidebar</p>
            </div>
          </div>
        ) : view === 'board' ? (
          <KanbanBoard />
        ) : (
          <ProjectSettings />
        )}
      </main>
    </div>
  );
}
