import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LogoutConfirmModal } from './components/LogoutConfirmModal';
import { IdleWarningModal } from './components/IdleWarningModal';
import { useIdleTimer } from './hooks/useIdleTimer';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { UserManagementPage } from './pages/UserManagementPage';
import { CreateBudgetPage } from './pages/CreateBudgetPage';
// Import the new Aircraft Catalog page
import { AircraftCatalogPage } from './pages/AircraftCatalogPage';
import { CreateContractPage } from './pages/CreateContractPage';
import { BudgetOverviewPage } from './pages/BudgetOverviewPage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';
import type { AuthUser } from './types/auth';

function AppRoutes() {
  const {
    user,
    token,
    isAuthenticated,
    sessionNotice,
    logout,
    clearSession,
    clearSessionNotice,
  } = useAuth();

  const [route, setRoute] = useState<string>(() => window.location.pathname || '/');
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const navigateTo = useCallback((nextRoute: string, replace = false) => {
    if (window.location.pathname !== nextRoute) {
      if (replace) {
        window.history.replaceState({}, '', nextRoute);
      } else {
        window.history.pushState({}, '', nextRoute);
      }
    }
    setRoute(nextRoute);
  }, []);

  const handleNavigate = useCallback(
    (nextRoute: string) => {
      navigateTo(nextRoute, false);
    },
    [navigateTo]
  );

  const getDefaultRoute = useCallback((targetUser: AuthUser | null): string => {
    return targetUser?.isSystemAdmin ? '/users' : '/';
  }, []);

  const mustChangePassword = Boolean(isAuthenticated && user?.mustChangePassword);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      if (route === '/change-password' || (sessionNotice && route !== '/login')) {
        navigateTo('/login', true);
      }
      return;
    }

    if (mustChangePassword && route !== '/change-password') {
      navigateTo('/change-password', true);
    }
  }, [isAuthenticated, mustChangePassword, route, sessionNotice, navigateTo]);

  const requestLogout = useCallback(() => {
    if (isLoggingOut) return;
    setIsLogoutModalOpen(true);
  }, [isLoggingOut]);

  const handleLogoutCancel = useCallback(() => {
    if (isLoggingOut) return;
    setIsLogoutModalOpen(false);
  }, [isLoggingOut]);

  const handleLogoutConfirm = useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout('logout');
      navigateTo('/login', true);
    } finally {
      setIsLogoutModalOpen(false);
      setIsLoggingOut(false);
    }
  }, [isLoggingOut, logout, navigateTo]);

  const handleIdleLogout = useCallback(async () => {
    setIsLogoutModalOpen(false);
    await logout('idle');
    navigateTo('/login', true);
  }, [logout, navigateTo]);

  const handleSessionExpired = useCallback(() => {
    setIsLogoutModalOpen(false);
    clearSession('expired');
    navigateTo('/login', true);
  }, [clearSession, navigateTo]);

  const idleTimer = useIdleTimer({
    enabled: isAuthenticated,
    token,
    onIdleLogout: handleIdleLogout,
    onSessionExpired: handleSessionExpired,
  });

  const handleLoginSuccess = useCallback(
    (loggedInUser: AuthUser) => {
      if (loggedInUser?.mustChangePassword) {
        navigateTo('/change-password', true);
        return;
      }
      navigateTo(getDefaultRoute(loggedInUser), false);
    },
    [getDefaultRoute, navigateTo]
  );

  const homeUser = user && user.role ? { username: user.username, role: user.role } : null;

  let content: ReactNode;

  if (mustChangePassword) {
    // Hard UI lock: never render or flash other routes while password change is required.
    content = (
      <ChangePasswordPage
        mandatory
        onBack={() => navigateTo(getDefaultRoute(user), true)}
        onSuccess={() => navigateTo(getDefaultRoute(user), true)}
        onRequestLogout={requestLogout}
      />
    );
  } else if (route === '/login') {
    content = (
      <LoginPage
        onLoginSuccess={handleLoginSuccess}
        onCancel={() => {
          clearSessionNotice();
          navigateTo('/');
        }}
      />
    );
  } else if (route === '/change-password') {
    content =
      isAuthenticated && user ? (
        <ChangePasswordPage
          mandatory={false}
          onBack={() => navigateTo(getDefaultRoute(user))}
          onSuccess={() => navigateTo(getDefaultRoute(user))}
          onRequestLogout={requestLogout}
        />
      ) : null;
  } else if (route === '/users') {
    content = (
      <UserManagementPage
        onBack={() => navigateTo('/')}
        onChangePassword={() => navigateTo('/change-password')}
        onRequestLogout={requestLogout}
      />
    );
} else if (route === '/catalog') {
    content = (
      <AircraftCatalogPage
        currentUser={homeUser}
        onBack={() => navigateTo('/')}
      />
    );
} else if (user?.isSystemAdmin) {
    content = (
      <UserManagementPage
        onBack={requestLogout}
        onChangePassword={() => navigateTo('/change-password')}
        onRequestLogout={requestLogout}
      />
    );
  } else if (route.startsWith('/budgets')) {
      content = (
        <BudgetOverviewPage
          onNavigate={handleNavigate}
          currentUser={homeUser}
        />
      );
    } else if (route.startsWith('/catalog')) {
      // Route for the Aircraft Models Catalog (US-AP-07..10)
      content = (
        <AircraftCatalogPage
          currentUser={homeUser}
          onBack={() => handleNavigate('/')}
        />
      );
    } else if (route === '/contracts/new') {
      // Create contract form (US-AP-03)
      content = (
        <CreateContractPage
          onNavigate={handleNavigate}
          currentUser={homeUser}
        />
      );
    } else if (route.startsWith('/budget')) {
      content = (
        <CreateBudgetPage
          onNavigate={handleNavigate}
          currentUser={homeUser}
        />
      );
  } else {
    content = (
      <HomePage
        currentUser={homeUser}
        onNavigate={handleNavigate}
        onLogout={requestLogout}
      />
    );
  }

  return (
    <>
      {content}

      <LogoutConfirmModal
        isOpen={isAuthenticated && isLogoutModalOpen}
        isSubmitting={isLoggingOut}
        onConfirm={() => {
          void handleLogoutConfirm();
        }}
        onCancel={handleLogoutCancel}
      />

      <IdleWarningModal
        isOpen={isAuthenticated && idleTimer.isWarningOpen}
        remainingSeconds={idleTimer.remainingSeconds}
        isExtending={idleTimer.isExtending}
        isLoggingOut={idleTimer.isLoggingOut}
        errorMsg={idleTimer.warningError}
        onStaySignedIn={() => {
          void idleTimer.staySignedIn();
        }}
        onSignOutNow={() => {
          void idleTimer.signOutNow();
        }}
      />
    </>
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