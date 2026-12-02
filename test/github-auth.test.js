import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { memoryStorage } from './fixtures/settings.js';

vi.mock('../src/state.js', () => ({ S: {} }));
import { S } from '../src/state.js';
import '../src/sync.js';

const methods = { ...S };
let local, session, nodes, fetch;
const response = (status, data = {}, headers = {}) => ({
  status, ok: status >= 200 && status < 300,
  headers: new Headers(headers), json: async () => data
});
function deferred() {
  let resolve;
  const promise = new Promise(yes => { resolve = yes; });
  return { promise, resolve };
}

beforeEach(() => {
  local = memoryStorage(); session = memoryStorage();
  nodes = new Map(['ghTokenInp', 'ghTokenSt'].map(id => [id, { value: '', textContent: '', placeholder: '' }]));
  fetch = vi.fn();
  vi.stubGlobal('localStorage', local);
  vi.stubGlobal('sessionStorage', session);
  vi.stubGlobal('document', { getElementById: id => nodes.get(id) || null });
  vi.stubGlobal('fetch', fetch);
  Object.assign(S, methods, {
    GH_KEY: 'mdb_gh_token', GH_REPO: 'bucala/Filmy', GH_BRANCH: 'main', GH_FILE: 'data.json',
    ghToken: '', _ghWriteBlocked: false, _ghTokenRequest: 0, autoPushTimer: null,
    getSyncRevision: vi.fn().mockReturnValue(''), scheduleAutoPush: vi.fn(), toast: vi.fn()
  });
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('public library downloads', () => {
  it.each(['', 'rejected-write-token'])('reads public JSON independently of the write token (%s)', async token => {
    S.ghToken = token;
    fetch.mockResolvedValue(response(200, { movies: [{ title: 'Život' }] }));
    expect(await S.ghFetchFile('data.json', true)).toEqual({ status: 200, payload: { movies: [{ title: 'Život' }] } });
    expect(fetch).toHaveBeenCalledWith('https://raw.githubusercontent.com/bucala/Filmy/main/data.json', {
      cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer'
    });
    expect(fetch.mock.calls[0][1].headers).toBeUndefined();
    expect(S.ghToken).toBe(token);
  });
  it('handles optional missing metadata and reports raw access errors without blaming a token', async () => {
    fetch.mockResolvedValueOnce(response(404)).mockResolvedValueOnce(response(403));
    expect(await S.ghFetchFile('data-live.json')).toEqual({ status: 404 });
    await expect(S.ghFetchFile('data.json')).rejects.toThrow('Verejné dáta');
  });
  it('loads an empty local library without requiring a write token', async () => {
    vi.useFakeTimers();
    S.all = []; S.autoPull = false; S.ghPull = vi.fn();
    S.autoCheckGitHub();
    await vi.advanceTimersByTimeAsync(600);
    expect(S.ghPull).toHaveBeenCalledOnce();
  });
});

describe('verified tab-only write credentials', () => {
  it('discards the legacy permanent token and resumes only this tab session', () => {
    local.setItem(S.GH_KEY, 'old-token');
    session.setItem(S.GH_KEY, 'verified-session-token');
    S.initGhSync();
    expect(S.ghToken).toBe('verified-session-token');
    expect(local.getItem(S.GH_KEY)).toBeNull();
    expect(nodes.get('ghTokenInp').value).toBe('');
    expect(nodes.get('ghTokenSt').textContent).toContain('do zatvorenia karty');
    session.removeItem(S.GH_KEY);
    S.initGhSync();
    expect(S.ghToken).toBe('');
  });
  it('does not activate or save a token before the actual repository accepts it', async () => {
    const check = deferred(); fetch.mockReturnValue(check.promise);
    nodes.get('ghTokenInp').value = ' new-token ';
    const saving = S.saveGhToken();
    expect(S.ghToken).toBe('');
    expect(session.getItem(S.GH_KEY)).toBeNull();
    expect(nodes.get('ghTokenInp').value).toBe('');
    check.resolve(response(200, { sha: 'core' }));
    expect(await saving).toBe(true);
    expect(S.ghToken).toBe('new-token');
    expect(session.getItem(S.GH_KEY)).toBe('new-token');
    expect(local.getItem(S.GH_KEY)).toBeNull();
    expect(fetch.mock.calls[0][0]).toContain('/repos/bucala/Filmy/contents/data.json?ref=main');
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer new-token');
  });
  it.each([401, 403, 404])('preserves the previous working credential when the replacement is rejected (%s)', async status => {
    S.ghToken = 'previous'; session.setItem(S.GH_KEY, 'previous');
    nodes.get('ghTokenInp').value = 'bad-replacement';
    fetch.mockResolvedValue(response(status));
    expect(await S.saveGhToken()).toBe(false);
    expect(S.ghToken).toBe('previous');
    expect(session.getItem(S.GH_KEY)).toBe('previous');
    expect(nodes.get('ghTokenSt').className).toContain('err');
  });
  it('does not activate an older verification response after the token was cleared', async () => {
    const check = deferred(); fetch.mockReturnValue(check.promise);
    nodes.get('ghTokenInp').value = 'pending';
    const saving = S.saveGhToken();
    expect(await S.saveGhToken()).toBe(true); // The field was cleared while checking.
    check.resolve(response(200));
    expect(await saving).toBe(false);
    expect(S.ghToken).toBe('');
    expect(session.getItem(S.GH_KEY)).toBeNull();
  });
  it('keeps only the most recently requested token when verifications finish out of order', async () => {
    const old = deferred(); fetch.mockReturnValueOnce(old.promise).mockResolvedValueOnce(response(200));
    nodes.get('ghTokenInp').value = 'old'; const first = S.saveGhToken();
    nodes.get('ghTokenInp').value = 'new'; expect(await S.saveGhToken()).toBe(true);
    old.resolve(response(200)); expect(await first).toBe(false);
    expect(session.getItem(S.GH_KEY)).toBe('new');
  });
  it('does not replace a token after a network failure', async () => {
    nodes.get('ghTokenInp').value = 'unverified'; fetch.mockRejectedValue(new Error('Offline'));
    expect(await S.saveGhToken()).toBe(false);
    expect(S.ghToken).toBe('');
    expect(session.getItem(S.GH_KEY)).toBeNull();
    expect(nodes.get('ghTokenSt').textContent).toContain('pripojenie');
  });
  it('still works in memory when session storage is denied', async () => {
    session.setItem = () => { throw new Error('Storage disabled'); };
    nodes.get('ghTokenInp').value = 'verified'; fetch.mockResolvedValue(response(200));
    expect(await S.saveGhToken()).toBe(true);
    expect(S.ghToken).toBe('verified');
  });
});

describe('authenticated writes and status handling', () => {
  it('uses the verified token for both SHA lookup and PUT', async () => {
    S.ghToken = 'write-token';
    fetch.mockResolvedValueOnce(response(200, { sha: 'previous-sha' })).mockResolvedValueOnce(response(200, { ok: true }));
    await S.ghPutFile('data.json', '{"movies":[]}');
    expect(fetch).toHaveBeenCalledTimes(2);
    for (const [, options] of fetch.mock.calls) expect(options.headers.Authorization).toBe('Bearer write-token');
    expect(JSON.parse(fetch.mock.calls[1][1].body).sha).toBe('previous-sha');
  });
  it('surfaces a PUT authentication failure with its HTTP status', async () => {
    S.ghToken = 'expired';
    fetch.mockResolvedValueOnce(response(200, { sha: 'previous' })).mockResolvedValueOnce(response(401));
    await expect(S.ghPutFile('data.json', '{}')).rejects.toMatchObject({ status: 401 });
  });
  it('does not mislabel permission denial as rate limiting', async () => {
    const denied = await S.ghRequestError(response(403), 'token');
    expect(denied.limited).toBe(false);
    expect(denied.message).toContain('Contents: Read and write');
    const limited = await S.ghRequestError(response(403, {}, { 'X-RateLimit-Remaining': '0' }), 'token');
    expect(limited.limited).toBe(true);
    const secondary = await S.ghRequestError(response(403, {}, { 'Retry-After': '60' }), 'token');
    expect(secondary.limited).toBe(true);
  });
});
