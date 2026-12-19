import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { keepAliveSession } from '../api/authApi';

// Aligned with backend app.session.idle-timeout-minutes=30 (25m + 2m warning + 3m margin).
export const DEFAULT_IDLE_TIMEOUT_MS = 25 * 60 * 1000;
export const DEFAULT_IDLE_WARNING_MS = 2 * 60 * 1000;

const ACTIVITY_THROTTLE_MS = 1000;
const COUNTDOWN_TICK_MS = 1000;

const ACTIVITY_EVENTS: ReadonlyArray<keyof WindowEventMap> = [
  'mousemove',
  'mousedown',
  'keydown',
  'click',
  'scroll',
  'touchstart',
];

export interface UseIdleTimerOptions {
  enabled: boolean;
  token?: string | null;
  idleTimeoutMs?: number;
  warningDurationMs?: number;
  keepAlive?: () => Promise<unknown>;
  onIdleLogout: () => void | Promise<void>;
  onSessionExpired?: () => void;
}

export interface UseIdleTimerResult {
  isWarningOpen: boolean;
  remainingSeconds: number;
  isExtending: boolean;
  isLoggingOut: boolean;
  warningError: string | null;
  staySignedIn: () => Promise<void>;
  signOutNow: () => Promise<void>;
}

interface ErrorLikeResponse {
  response?: {
    status?: number;
    data?: {
      errorCode?: string;
      message?: string;
    };
  };
}

function parsePositiveEnvMs(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function getTokenExpiryMs(token: string | null | undefined): number | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length < 2) return null;

  try {
    // Convert Base64URL payload to standard Base64 before decoding.
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const payload = JSON.parse(atob(padded)) as { exp?: unknown };
    return typeof payload.exp === 'number' && Number.isFinite(payload.exp)
      ? payload.exp * 1000
      : null;
  } catch {
    return null;
  }
}

function getHttpStatus(err: unknown): number | undefined {
  if (axios.isAxiosError(err)) {
    return err.response?.status;
  }
  if (typeof err === 'object' && err !== null && 'response' in err) {
    return (err as ErrorLikeResponse).response?.status;
  }
  return undefined;
}

function getKeepAliveErrorMessage(err: unknown): string {
  const status = getHttpStatus(err);
  const data =
    typeof err === 'object' && err !== null && 'response' in err
      ? (err as ErrorLikeResponse).response?.data
      : undefined;

  if (status === 503 || data?.errorCode === 'DATABASE_ERROR') {
    return 'Unable to reach the database to extend your session. Please try again.';
  }
  if (typeof data?.message === 'string' && data.message.trim().length > 0) {
    return data.message;
  }
  return 'Unable to extend your session. Please check your connection and try again.';
}

export function useIdleTimer({
  enabled,
  token = null,
  idleTimeoutMs,
  warningDurationMs,
  keepAlive = keepAliveSession,
  onIdleLogout,
  onSessionExpired,
}: UseIdleTimerOptions): UseIdleTimerResult {
  const effectiveIdleTimeoutMs =
    idleTimeoutMs ??
    parsePositiveEnvMs(
      import.meta.env.VITE_IDLE_TIMEOUT_MS,
      DEFAULT_IDLE_TIMEOUT_MS
    );

  const effectiveWarningDurationMs =
    warningDurationMs ??
    parsePositiveEnvMs(
      import.meta.env.VITE_IDLE_WARNING_MS,
      DEFAULT_IDLE_WARNING_MS
    );

  const [isWarningOpen, setIsWarningOpen] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(() =>
    Math.ceil(effectiveWarningDurationMs / 1000)
  );
  const [isExtending, setIsExtending] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [warningError, setWarningError] = useState<string | null>(null);

  const idleTimerRef = useRef<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);
  const autoLogoutTimerRef = useRef<number | null>(null);

  const lastActivityRef = useRef<number>(0);
  const lastThrottleRef = useRef<number>(0);
  const warningDeadlineRef = useRef<number | null>(null);

  const enabledRef = useRef<boolean>(enabled);
  const tokenRef = useRef<string | null>(token);
  const isWarningOpenRef = useRef<boolean>(false);
  const isExtendingRef = useRef<boolean>(false);
  const hasTriggeredEndRef = useRef<boolean>(false);

  const keepAliveRef = useRef(keepAlive);
  const onIdleLogoutRef = useRef(onIdleLogout);
  const onSessionExpiredRef = useRef(onSessionExpired);

  // Store callbacks and token in refs so inline props in parent renders never reset the timer.
  useEffect(() => {
    tokenRef.current = token;
    keepAliveRef.current = keepAlive;
    onIdleLogoutRef.current = onIdleLogout;
    onSessionExpiredRef.current = onSessionExpired;
  }, [token, keepAlive, onIdleLogout, onSessionExpired]);

  const clearWarningTimers = useCallback(() => {
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    if (autoLogoutTimerRef.current !== null) {
      window.clearTimeout(autoLogoutTimerRef.current);
      autoLogoutTimerRef.current = null;
    }
  }, []);

  const clearAllTimers = useCallback(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    clearWarningTimers();
  }, [clearWarningTimers]);

  const triggerSessionExpired = useCallback(() => {
    if (hasTriggeredEndRef.current) return;
    hasTriggeredEndRef.current = true;
    clearAllTimers();
    isWarningOpenRef.current = false;
    isExtendingRef.current = false;
    warningDeadlineRef.current = null;
    setIsWarningOpen(false);
    setIsExtending(false);
    setWarningError(null);

    if (onSessionExpiredRef.current) {
      onSessionExpiredRef.current();
    } else {
      void onIdleLogoutRef.current();
    }
  }, [clearAllTimers]);

  const triggerIdleLogout = useCallback(
    async (closeImmediately: boolean) => {
      if (hasTriggeredEndRef.current) return;
      hasTriggeredEndRef.current = true;
      clearAllTimers();
      warningDeadlineRef.current = null;
      setWarningError(null);

      if (closeImmediately) {
        isWarningOpenRef.current = false;
        setIsWarningOpen(false);
      }

      setIsLoggingOut(true);
      try {
        await onIdleLogoutRef.current();
      } finally {
        isWarningOpenRef.current = false;
        setIsWarningOpen(false);
        setIsLoggingOut(false);
      }
    },
    [clearAllTimers]
  );

  const openWarning = useCallback(
    (deadlineMs: number) => {
      if (!enabledRef.current || hasTriggeredEndRef.current) return;

      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      clearWarningTimers();

      const now = Date.now();
      const expiryMs = getTokenExpiryMs(tokenRef.current);
      if (expiryMs !== null && now >= expiryMs) {
        triggerSessionExpired();
        return;
      }

      const remainingMs = Math.max(0, deadlineMs - now);
      if (remainingMs === 0) {
        void triggerIdleLogout(true);
        return;
      }

      warningDeadlineRef.current = deadlineMs;
      isWarningOpenRef.current = true;
      setWarningError(null);
      setRemainingSeconds(Math.ceil(remainingMs / 1000));
      setIsWarningOpen(true);

      countdownIntervalRef.current = window.setInterval(() => {
        const currentDeadline = warningDeadlineRef.current;
        if (currentDeadline === null || hasTriggeredEndRef.current) {
          clearWarningTimers();
          return;
        }

        const currentNow = Date.now();
        const currentExpiryMs = getTokenExpiryMs(tokenRef.current);
        if (currentExpiryMs !== null && currentNow >= currentExpiryMs) {
          triggerSessionExpired();
          return;
        }

        const nextRemainingMs = Math.max(0, currentDeadline - currentNow);
        setRemainingSeconds(Math.ceil(nextRemainingMs / 1000));

        if (nextRemainingMs === 0 && !isExtendingRef.current) {
          void triggerIdleLogout(true);
        }
      }, COUNTDOWN_TICK_MS);

      autoLogoutTimerRef.current = window.setTimeout(() => {
        if (hasTriggeredEndRef.current || isExtendingRef.current) return;

        const currentExpiryMs = getTokenExpiryMs(tokenRef.current);
        if (currentExpiryMs !== null && Date.now() >= currentExpiryMs) {
          triggerSessionExpired();
          return;
        }

        void triggerIdleLogout(true);
      }, remainingMs);
    },
    [clearWarningTimers, triggerIdleLogout, triggerSessionExpired]
  );

  const scheduleIdleCheck = useCallback(() => {
    if (
      !enabledRef.current ||
      hasTriggeredEndRef.current ||
      isWarningOpenRef.current
    ) {
      return;
    }

    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }

    const now = Date.now();
    const expiryMs = getTokenExpiryMs(tokenRef.current);
    if (expiryMs !== null && now >= expiryMs) {
      triggerSessionExpired();
      return;
    }

    const elapsed = now - lastActivityRef.current;
    if (elapsed >= effectiveIdleTimeoutMs) {
      const deadline =
        lastActivityRef.current +
        effectiveIdleTimeoutMs +
        effectiveWarningDurationMs;
      openWarning(deadline);
      return;
    }

    const waitMs = effectiveIdleTimeoutMs - elapsed;
    idleTimerRef.current = window.setTimeout(() => {
      if (
        !enabledRef.current ||
        hasTriggeredEndRef.current ||
        isWarningOpenRef.current
      ) {
        return;
      }

      const currentExpiryMs = getTokenExpiryMs(tokenRef.current);
      if (currentExpiryMs !== null && Date.now() >= currentExpiryMs) {
        triggerSessionExpired();
        return;
      }

      const deadline =
        lastActivityRef.current +
        effectiveIdleTimeoutMs +
        effectiveWarningDurationMs;
      openWarning(deadline);
    }, waitMs);
  }, [
    effectiveIdleTimeoutMs,
    effectiveWarningDurationMs,
    openWarning,
    triggerSessionExpired,
  ]);

  const staySignedIn = useCallback(async () => {
    if (
      !enabledRef.current ||
      !isWarningOpenRef.current ||
      isExtendingRef.current ||
      hasTriggeredEndRef.current
    ) {
      return;
    }

    const expiryMs = getTokenExpiryMs(tokenRef.current);
    if (expiryMs !== null && Date.now() >= expiryMs) {
      triggerSessionExpired();
      return;
    }

    isExtendingRef.current = true;
    setIsExtending(true);
    setWarningError(null);

    try {
      await keepAliveRef.current();
      if (!enabledRef.current || hasTriggeredEndRef.current) {
        return;
      }

      // Guard against absolute JWT expiration occurring while keep-alive was in flight.
      const postExpiryMs = getTokenExpiryMs(tokenRef.current);
      if (postExpiryMs !== null && Date.now() >= postExpiryMs) {
        triggerSessionExpired();
        return;
      }

      clearWarningTimers();
      const now = Date.now();
      lastActivityRef.current = now;
      lastThrottleRef.current = now;
      warningDeadlineRef.current = null;
      isWarningOpenRef.current = false;
      setIsWarningOpen(false);
      setRemainingSeconds(Math.ceil(effectiveWarningDurationMs / 1000));
      setWarningError(null);
      scheduleIdleCheck();
    } catch (err) {
      if (!enabledRef.current || hasTriggeredEndRef.current) {
        return;
      }

      if (getHttpStatus(err) === 401) {
        triggerSessionExpired();
        return;
      }

      const currentDeadline = warningDeadlineRef.current;
      if (currentDeadline !== null && Date.now() >= currentDeadline) {
        void triggerIdleLogout(true);
        return;
      }

      setWarningError(getKeepAliveErrorMessage(err));
    } finally {
      isExtendingRef.current = false;
      setIsExtending(false);
    }
  }, [
    clearWarningTimers,
    effectiveWarningDurationMs,
    scheduleIdleCheck,
    triggerIdleLogout,
    triggerSessionExpired,
  ]);

  const signOutNow = useCallback(async () => {
    if (!enabledRef.current || hasTriggeredEndRef.current) return;
    await triggerIdleLogout(false);
  }, [triggerIdleLogout]);

  useEffect(() => {
    enabledRef.current = enabled;

    if (!enabled) {
      clearAllTimers();
      hasTriggeredEndRef.current = false;
      isWarningOpenRef.current = false;
      isExtendingRef.current = false;
      warningDeadlineRef.current = null;
      setIsWarningOpen(false);
      setIsExtending(false);
      setIsLoggingOut(false);
      setWarningError(null);
      setRemainingSeconds(Math.ceil(effectiveWarningDurationMs / 1000));
      return;
    }

    const now = Date.now();
    hasTriggeredEndRef.current = false;
    isWarningOpenRef.current = false;
    isExtendingRef.current = false;
    warningDeadlineRef.current = null;
    lastActivityRef.current = now;
    lastThrottleRef.current = now;
    setIsWarningOpen(false);
    setIsExtending(false);
    setIsLoggingOut(false);
    setWarningError(null);
    setRemainingSeconds(Math.ceil(effectiveWarningDurationMs / 1000));

    scheduleIdleCheck();

    const handleActivity = () => {
      // Ignore passive events while the warning modal is open so the user
      // must explicitly confirm staying signed in.
      if (
        !enabledRef.current ||
        isWarningOpenRef.current ||
        hasTriggeredEndRef.current
      ) {
        return;
      }

      const eventNow = Date.now();
      if (eventNow - lastThrottleRef.current < ACTIVITY_THROTTLE_MS) {
        return;
      }

      lastThrottleRef.current = eventNow;
      lastActivityRef.current = eventNow;
      scheduleIdleCheck();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible' || !enabledRef.current) {
        return;
      }
      if (hasTriggeredEndRef.current) return;

      if (isWarningOpenRef.current) {
        const currentExpiryMs = getTokenExpiryMs(tokenRef.current);
        if (currentExpiryMs !== null && Date.now() >= currentExpiryMs) {
          triggerSessionExpired();
          return;
        }

        const currentDeadline = warningDeadlineRef.current;
        if (currentDeadline !== null) {
          const nextRemainingMs = Math.max(0, currentDeadline - Date.now());
          setRemainingSeconds(Math.ceil(nextRemainingMs / 1000));
          if (nextRemainingMs === 0 && !isExtendingRef.current) {
            void triggerIdleLogout(true);
          }
        }
        return;
      }

      scheduleIdleCheck();
    };

    for (const eventName of ACTIVITY_EVENTS) {
      window.addEventListener(eventName, handleActivity, { passive: true });
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearAllTimers();
      for (const eventName of ACTIVITY_EVENTS) {
        window.removeEventListener(eventName, handleActivity);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [
    enabled,
    effectiveIdleTimeoutMs,
    effectiveWarningDurationMs,
    clearAllTimers,
    scheduleIdleCheck,
    triggerIdleLogout,
    triggerSessionExpired,
  ]);

  return {
    isWarningOpen,
    remainingSeconds,
    isExtending,
    isLoggingOut,
    warningError,
    staySignedIn,
    signOutNow,
  };
}