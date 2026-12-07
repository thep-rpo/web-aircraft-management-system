import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/dashboard';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  requireRoleAdmin?: boolean;
  requireSystemAdmin?: boolean;
  onUnauthenticated: () => void;
  onBackHome?: () => void;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
  requireRoleAdmin = false,
  requireSystemAdmin = false,
  onUnauthenticated,
  onBackHome,
}) => {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated || !user) {
    onUnauthenticated();
    return null;
  }

  const roleMismatch =
    allowedRoles &&
    allowedRoles.length > 0 &&
    (!user.role || !allowedRoles.includes(user.role));

  const adminMismatch =
    (requireRoleAdmin && !user.isRoleAdmin && !user.isSystemAdmin) ||
    (requireSystemAdmin && !user.isSystemAdmin);

  if (roleMismatch || adminMismatch) {
    return (
      <div className="min-h-screen bg-[#0a0d09] text-[#d9d6c0] flex items-center justify-center p-4">
        <div className="max-w-md w-full border border-[#d9482b] bg-[#11150e] p-6 text-center">
          <ShieldAlert className="w-10 h-10 text-[#d9482b] mx-auto mb-3" />
          <h2 className="text-lg font-bold text-[#ece6c4] mb-2">
            Μη Εξουσιοδοτημένη Πρόσβαση (403)
          </h2>
          <p className="text-sm text-[#8b9479] mb-5">
            Ο ρόλος σας δεν διαθέτει δικαιώματα προβολής αυτής της ενότητας.
          </p>
          {onBackHome && (
            <button
              onClick={onBackHome}
              className="px-4 py-2 bg-[#7d8f3f] hover:bg-[#93a64a] text-[#0a0d09] font-bold text-sm"
            >
              Επιστροφή στην Αρχική
            </button>
          )}
        </div>
      </div>
    );
  }

  return <>{children}</>;
};