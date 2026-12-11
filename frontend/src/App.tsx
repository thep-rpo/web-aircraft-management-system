import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { CreateBudgetPage } from './pages/CreateBudgetPage';
import { BudgetOverviewPage } from './pages/BudgetOverviewPage';

function AppRoutes() {
  const { user, logout } = useAuth();
  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');

  useEffect(() => {
    const handlePopState = () => {
      setRoute(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleNavigate = (nextRoute: string) => {
    if (nextRoute !== route) {
      window.history.pushState({}, '', nextRoute);
      setRoute(nextRoute);
    }
  };

  const handleLogout = () => {
    logout();
    handleNavigate('/');
  };

  if (route === '/login') {
    return (
      <LoginPage
        onLoginSuccess={() => handleNavigate('/')}
        onCancel={() => handleNavigate('/')}
      />
    );
  }

  const homeUser =
    user && user.role
      ? { username: user.username, role: user.role }
      : null;

  if (route.startsWith('/budgets')) {
    return (
      <BudgetOverviewPage
        onNavigate={handleNavigate}
        currentUser={homeUser}
      />
    );
  }

  if (route.startsWith('/budget')) {
    return (
      <CreateBudgetPage
        onNavigate={handleNavigate}
        currentUser={homeUser}
      />
    );
  }

  return (
    <HomePage
      currentUser={homeUser}
      onNavigate={handleNavigate}
      onLogout={handleLogout}
    />
  );
}

export function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

export default App;