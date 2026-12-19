import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, cleanup } from '@testing-library/react';
import {
  useIdleTimer,
  DEFAULT_IDLE_TIMEOUT_MS,
  DEFAULT_IDLE_WARNING_MS,
} from './useIdleTimer';
import { keepAliveSession } from '../api/authApi';

vi.mock('../api/authApi', () => ({
  keepAliveSession: vi.fn(),
}));

const BASE_TIME = new Date('2026-12-19T09:00:00.000Z').getTime();

const originalVisibilityDescriptor = Object.getOwnPropertyDescriptor(
  document,
  'visibilityState'
);

function createFakeJwt(expSeconds: number): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const payload = btoa(JSON.stringify({ sub: 'user1', exp: expSeconds }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${header}.${payload}.sig`;
}

function createDeferred<T = void>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function setVisibilityState(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => state,
  });
}

describe('useIdleTimer (T-107)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(BASE_TIME);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllEnvs();
    if (originalVisibilityDescriptor) {
      Object.defineProperty(
        document,
        'visibilityState',
        originalVisibilityDescriptor
      );
    }
  });

  it('stays inactive when enabled is false', async () => {
    const onIdleLogout = vi.fn();
    const onSessionExpired = vi.fn();

    const { result } = renderHook(() =>
      useIdleTimer({
        enabled: false,
        idleTimeoutMs: 10_000,
        warningDurationMs: 5_000,
        onIdleLogout,
        onSessionExpired,
      })
    );

    expect(result.current.isWarningOpen).toBe(false);
    expect(result.current.remainingSeconds).toBe(5);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(20_000);
    });

    expect(result.current.isWarningOpen).toBe(false);
    expect(onIdleLogout).not.toHaveBeenCalled();
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it('uses default 25m idle timeout and 2m warning duration when env vars are unset', async () => {
    vi.stubEnv('VITE_IDLE_TIMEOUT_MS', '');
    vi.stubEnv('VITE_IDLE_WARNING_MS', '');

    expect(DEFAULT_IDLE_TIMEOUT_MS).toBe(25 * 60 * 1000);
    expect(DEFAULT_IDLE_WARNING_MS).toBe(2 * 60 * 1000);

    const { result } = renderHook(() =>
      useIdleTimer({
        enabled: true,
        onIdleLogout: vi.fn(),
      })
    );

    expect(result.current.remainingSeconds).toBe(120);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(DEFAULT_IDLE_TIMEOUT_MS - 1);
    });
    expect(result.current.isWarningOpen).toBe(false);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(result.current.isWarningOpen).toBe(true);
    expect(result.current.remainingSeconds).toBe(120);
  });

  it('resets idle timer on user activity and throttles rapid events within 1000ms', async () => {
    const { result } = renderHook(() =>
      useIdleTimer({
        enabled: true,
        idleTimeoutMs: 10_000,
        warningDurationMs: 5_000,
        onIdleLogout: vi.fn(),
      })
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(6_000);
    });

    // Accepted (>= 1000ms since start) -> resets idle deadline to t=16000
    act(() => {
      window.dispatchEvent(new Event('mousemove'));
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });

    // Ignored (< 1000ms since previous accepted activity) -> deadline stays t=16000
    act(() => {
      window.dispatchEvent(new Event('keydown'));
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(9_499);
    });
    expect(result.current.isWarningOpen).toBe(false);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(result.current.isWarningOpen).toBe(true);
    expect(result.current.remainingSeconds).toBe(5);
  });

  it('counts down, ignores passive activity while warning is open, and auto-logs out once at zero', async () => {
    const onIdleLogout = vi.fn().mockResolvedValue(undefined);

    const { result } = renderHook(() =>
      useIdleTimer({
        enabled: true,
        idleTimeoutMs: 10_000,
        warningDurationMs: 5_000,
        onIdleLogout,
      })
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    expect(result.current.isWarningOpen).toBe(true);
    expect(result.current.remainingSeconds).toBe(5);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000);
    });
    expect(result.current.remainingSeconds).toBe(3);

    // Passive events must not dismiss the modal or reset the countdown
    act(() => {
      window.dispatchEvent(new Event('mousemove'));
      window.dispatchEvent(new Event('click'));
    });
    expect(result.current.isWarningOpen).toBe(true);
    expect(result.current.remainingSeconds).toBe(3);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3_000);
    });
    expect(onIdleLogout).toHaveBeenCalledTimes(1);
    expect(result.current.isWarningOpen).toBe(false);
    expect(result.current.isLoggingOut).toBe(false);
  });

  it('extends session via staySignedIn, guards against duplicate clicks, and restarts idle timer', async () => {
    const deferred = createDeferred<void>();
    const keepAlive = vi.fn(() => deferred.promise);

    const { result } = renderHook(() =>
      useIdleTimer({
        enabled: true,
        idleTimeoutMs: 10_000,
        warningDurationMs: 5_000,
        keepAlive,
        onIdleLogout: vi.fn(),
      })
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    expect(result.current.isWarningOpen).toBe(true);

    let firstPromise!: Promise<void>;
    act(() => {
      firstPromise = result.current.staySignedIn();
      void result.current.staySignedIn(); // ignored while extending
    });

    expect(result.current.isExtending).toBe(true);
    expect(keepAlive).toHaveBeenCalledTimes(1);

    await act(async () => {
      deferred.resolve();
      await firstPromise;
    });

    expect(result.current.isExtending).toBe(false);
    expect(result.current.isWarningOpen).toBe(false);
    expect(result.current.warningError).toBeNull();
    expect(result.current.remainingSeconds).toBe(5);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(9_999);
    });
    expect(result.current.isWarningOpen).toBe(false);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(result.current.isWarningOpen).toBe(true);
  });

  it('uses default keepAliveSession API helper when no custom keepAlive callback is provided', async () => {
    vi.mocked(keepAliveSession).mockResolvedValueOnce(undefined as never);

    const { result } = renderHook(() =>
      useIdleTimer({
        enabled: true,
        idleTimeoutMs: 10_000,
        warningDurationMs: 5_000,
        onIdleLogout: vi.fn(),
      })
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });

    await act(async () => {
      await result.current.staySignedIn();
    });

    expect(keepAliveSession).toHaveBeenCalledTimes(1);
    expect(result.current.isWarningOpen).toBe(false);
  });

  it('maps keep-alive errors (503, custom message, generic) and handles 401 as session expiration', async () => {
    const keepAlive = vi
      .fn()
      .mockRejectedValueOnce({
        response: { status: 503, data: { errorCode: 'DATABASE_ERROR' } },
      })
      .mockRejectedValueOnce({
        response: { status: 500, data: { message: 'Temporary outage' } },
      })
      .mockRejectedValueOnce(new Error('Network down'))
      .mockRejectedValueOnce({
        response: { status: 401 },
      });
    const onIdleLogout = vi.fn();
    const onSessionExpired = vi.fn();

    const { result } = renderHook(() =>
      useIdleTimer({
        enabled: true,
        idleTimeoutMs: 10_000,
        warningDurationMs: 5_000,
        keepAlive,
        onIdleLogout,
        onSessionExpired,
      })
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });

    await act(async () => {
      await result.current.staySignedIn();
    });
    expect(result.current.isWarningOpen).toBe(true);
    expect(result.current.warningError).toBe(
      'Unable to reach the database to extend your session. Please try again.'
    );

    await act(async () => {
      await result.current.staySignedIn();
    });
    expect(result.current.warningError).toBe('Temporary outage');

    await act(async () => {
      await result.current.staySignedIn();
    });
    expect(result.current.warningError).toBe(
      'Unable to extend your session. Please check your connection and try again.'
    );

    await act(async () => {
      await result.current.staySignedIn();
    });
    expect(result.current.isWarningOpen).toBe(false);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
    expect(onIdleLogout).not.toHaveBeenCalled();
  });

  it('logs out immediately when keep-alive fails after warning deadline has already passed', async () => {
    const deferred = createDeferred<void>();
    const onIdleLogout = vi.fn().mockResolvedValue(undefined);

    const { result } = renderHook(() =>
      useIdleTimer({
        enabled: true,
        idleTimeoutMs: 10_000,
        warningDurationMs: 5_000,
        keepAlive: () => deferred.promise,
        onIdleLogout,
      })
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });

    let extendPromise!: Promise<void>;
    act(() => {
      extendPromise = result.current.staySignedIn();
    });

    // Deadline passes while request is in flight: auto-logout waits for request to settle
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000);
    });
    expect(onIdleLogout).not.toHaveBeenCalled();

    await act(async () => {
      deferred.reject(new Error('Network down'));
      await extendPromise;
    });

    expect(onIdleLogout).toHaveBeenCalledTimes(1);
    expect(result.current.isWarningOpen).toBe(false);
    expect(result.current.isExtending).toBe(false);
  });

  it('handles signOutNow with isLoggingOut state and ignores duplicate calls', async () => {
    const logoutDeferred = createDeferred<void>();
    const onIdleLogout = vi.fn(() => logoutDeferred.promise);

    const { result } = renderHook(() =>
      useIdleTimer({
        enabled: true,
        idleTimeoutMs: 10_000,
        warningDurationMs: 5_000,
        onIdleLogout,
      })
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });

    let signOutPromise!: Promise<void>;
    act(() => {
      signOutPromise = result.current.signOutNow();
      void result.current.signOutNow();
    });

    expect(result.current.isLoggingOut).toBe(true);
    expect(result.current.isWarningOpen).toBe(true);
    expect(onIdleLogout).toHaveBeenCalledTimes(1);

    await act(async () => {
      logoutDeferred.resolve();
      await signOutPromise;
    });

    expect(result.current.isLoggingOut).toBe(false);
    expect(result.current.isWarningOpen).toBe(false);
  });

  it('triggers onSessionExpired (or falls back to onIdleLogout) when JWT expires', async () => {
    // 1. Token already expired when idle timer completes
    const expiredToken = createFakeJwt(Math.floor((BASE_TIME + 5_000) / 1000));
    const onIdleLogout1 = vi.fn();
    const onSessionExpired1 = vi.fn();

    const first = renderHook(() =>
      useIdleTimer({
        enabled: true,
        token: expiredToken,
        idleTimeoutMs: 10_000,
        warningDurationMs: 5_000,
        onIdleLogout: onIdleLogout1,
        onSessionExpired: onSessionExpired1,
      })
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });

    expect(onSessionExpired1).toHaveBeenCalledTimes(1);
    expect(onIdleLogout1).not.toHaveBeenCalled();
    expect(first.result.current.isWarningOpen).toBe(false);
    first.unmount();

    // 2. Token expires while keep-alive is in flight
    vi.setSystemTime(BASE_TIME);
    const midFlightToken = createFakeJwt(
      Math.floor((BASE_TIME + 12_000) / 1000)
    );
    const deferred = createDeferred<void>();
    const onSessionExpired2 = vi.fn();

    const second = renderHook(() =>
      useIdleTimer({
        enabled: true,
        token: midFlightToken,
        idleTimeoutMs: 10_000,
        warningDurationMs: 5_000,
        keepAlive: () => deferred.promise,
        onIdleLogout: vi.fn(),
        onSessionExpired: onSessionExpired2,
      })
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });

    let extendPromise!: Promise<void>;
    act(() => {
      extendPromise = second.result.current.staySignedIn();
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_500);
      deferred.resolve();
      await extendPromise;
    });

    expect(onSessionExpired2).toHaveBeenCalledTimes(1);
    expect(second.result.current.isWarningOpen).toBe(false);
    second.unmount();

    // 3. Fallback to onIdleLogout when onSessionExpired is omitted
    vi.setSystemTime(BASE_TIME);
    const onIdleLogoutFallback = vi.fn();
    renderHook(() =>
      useIdleTimer({
        enabled: true,
        token: createFakeJwt(Math.floor((BASE_TIME - 1_000) / 1000)),
        idleTimeoutMs: 10_000,
        warningDurationMs: 5_000,
        onIdleLogout: onIdleLogoutFallback,
      })
    );

    expect(onIdleLogoutFallback).toHaveBeenCalledTimes(1);
  });

  it('recalculates countdown and triggers logout on visibilitychange', async () => {
    const onIdleLogout = vi.fn().mockResolvedValue(undefined);

    const { result } = renderHook(() =>
      useIdleTimer({
        enabled: true,
        idleTimeoutMs: 10_000,
        warningDurationMs: 5_000,
        onIdleLogout,
      })
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    expect(result.current.isWarningOpen).toBe(true);
    expect(result.current.remainingSeconds).toBe(5);

    setVisibilityState('visible');
    vi.setSystemTime(BASE_TIME + 13_000);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current.remainingSeconds).toBe(2);
    expect(onIdleLogout).not.toHaveBeenCalled();

    vi.setSystemTime(BASE_TIME + 16_000);
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(onIdleLogout).toHaveBeenCalledTimes(1);
    expect(result.current.isWarningOpen).toBe(false);
  });

  it('clears timers and resets state when enabled transitions from true to false', async () => {
    const onIdleLogout = vi.fn();

    const { result, rerender } = renderHook(
      ({ enabled }) =>
        useIdleTimer({
          enabled,
          idleTimeoutMs: 10_000,
          warningDurationMs: 5_000,
          onIdleLogout,
        }),
      { initialProps: { enabled: true } }
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    expect(result.current.isWarningOpen).toBe(true);

    rerender({ enabled: false });

    expect(result.current.isWarningOpen).toBe(false);
    expect(result.current.isExtending).toBe(false);
    expect(result.current.isLoggingOut).toBe(false);
    expect(result.current.warningError).toBeNull();
    expect(result.current.remainingSeconds).toBe(5);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(20_000);
    });
    expect(onIdleLogout).not.toHaveBeenCalled();
  });
});