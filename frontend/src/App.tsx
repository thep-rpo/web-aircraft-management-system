import { useState } from 'react';
import { HomePage } from './pages/HomePage';
import type { UserRole } from './types/dashboard';

export function App() {
  const [user, setUser] = useState<{ username: string; role: UserRole } | null>({
    username: 'sminagos_papadopoulos',
    role: 'PROCUREMENT_OFFICER',
  });

  const handleNavigate = (route: string) => {
    console.log('Navigating to:', route);
  };

  return (
    <div>
      <div className="bg-slate-800 text-xs text-slate-300 px-4 py-1.5 flex flex-wrap items-center gap-2 border-b border-slate-700">
        <span className="font-semibold text-amber-400">Dev Role Switcher:</span>
        <button
          onClick={() => setUser(null)}
          className="px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600"
        >
          Επισκέπτης (No Login)
        </button>
        <button
          onClick={() =>
            setUser({ username: 'officer_1', role: 'PROCUREMENT_OFFICER' })
          }
          className="px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600"
        >
          Αξιωματικός Προμηθειών
        </button>
        <button
          onClick={() =>
            setUser({ username: 'engineer_1', role: 'FLEET_ENGINEER' })
          }
          className="px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600"
        >
          Μηχανικός Στόλου
        </button>
        <button
          onClick={() =>
            setUser({ username: 'commander_1', role: 'SQUADRON_COMMANDER' })
          }
          className="px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600"
        >
          Διοικητής Μοίρας
        </button>
      </div>

      <HomePage
        currentUser={user}
        onNavigate={handleNavigate}
        onLogout={() => setUser(null)}
      />
    </div>
  );
}

export default App;