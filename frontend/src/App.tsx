import { useState } from 'react';
import { HomePage } from './pages/HomePage';
import type { UserRole } from './types/dashboard';

interface Aircraft {
  id: number;
  model: string;
  manufacturer: string;
  capacity: number;
}

export function App() {
  const [user, setUser] = useState<{ username: string; role: UserRole } | null>({
    username: 'sminagos_papadopoulos',
    role: 'PROCUREMENT_OFFICER',
  });

  const [aircraftList, setAircraftList] = useState<Aircraft[]>([]);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const handleNavigate = (route: string) => {
    console.log('Navigating to:', route);
  };

  const handleFetchAircraft = async () => {
    setLoading(true);
    setApiError(null);

    try {
      const response = await fetch('http://localhost:8080/api/aircraft');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data: Aircraft[] = await response.json();
      setAircraftList(data);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Connection failed');
    } finally {
      setLoading(false);
    }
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

        {/* API Test Button */}
        <button
          onClick={handleFetchAircraft}
          disabled={loading}
          className="ml-auto px-2.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
        >
          {loading ? 'Loading DB...' : 'Fetch Aircraft (API)'}
        </button>
      </div>

      {/* API Result Banner */}
      {(apiError || aircraftList.length > 0) && (
        <div className="bg-slate-900 text-slate-200 px-4 py-2 text-sm border-b border-slate-700">
          {apiError && (
            <span className="text-red-400">API Error: {apiError}</span>
          )}
          {aircraftList.length > 0 && (
            <ul className="flex flex-wrap gap-4">
              {aircraftList.map((plane) => (
                <li key={plane.id} className="text-emerald-400">
                  #{plane.id}: {plane.manufacturer} {plane.model} ({plane.capacity} seats)
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <HomePage
        currentUser={user}
        onNavigate={handleNavigate}
        onLogout={() => setUser(null)}
      />
    </div>
  );
}

export default App;