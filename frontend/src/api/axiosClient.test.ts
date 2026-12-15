import { describe, it, expect, beforeEach, vi } from 'vitest';
import api, { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from './axiosClient';

function createJwtWithExp(expSeconds: number): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(JSON.stringify({ sub: 'sysadmin', exp: expSeconds }));
  return `${header}.${payload}.signature`;
}

describe('axiosClient interceptors (T-106)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('attaches Authorization Bearer header when token is valid and unexpired', async () => {
    const validToken = createJwtWithExp(Math.floor(Date.now() / 1000) + 3600);
    localStorage.setItem(TOKEN_STORAGE_KEY, validToken);

    const handler = (api.interceptors.request as unknown as { handlers: Array<{ fulfilled: (cfg: any) => any }> })
      .handlers[0].fulfilled;

    const config = await handler({ headers: {} });
    expect(config.headers.Authorization).toBe(`Bearer ${validToken}`);
  });

  it('clears storage and dispatches auth:unauthorized when token is expired', async () => {
    const expiredToken = createJwtWithExp(Math.floor(Date.now() / 1000) - 60);
    localStorage.setItem(TOKEN_STORAGE_KEY, expiredToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify({ username: 'sysadmin' }));

    const dispatchSpy = vi.spyOn(window, 'dispatchEvent');
    const handler = (api.interceptors.request as unknown as { handlers: Array<{ fulfilled: (cfg: any) => any }> })
      .handlers[0].fulfilled;

    const config = await handler({ headers: {} });

    expect(config.headers.Authorization).toBeUndefined();
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(USER_STORAGE_KEY)).toBeNull();
    expect(dispatchSpy).toHaveBeenCalledWith(expect.objectContaining({ type: 'auth:unauthorized' }));
  });
});