import crypto from 'node:crypto';
import https from 'node:https';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const REQUEST_TIMEOUT_MS = 4000;
const POW_TIME_BUDGET_MS = 3500;
const POW_MAX_NONCE = 8000000;

function rawRequest(agent, urlObj, extraHeaders) {
  return new Promise(function (resolve, reject) {
    const req = https.request({
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      method: 'GET',
      agent: agent,
      timeout: REQUEST_TIMEOUT_MS,
      headers: Object.assign({
        'User-Agent': UA,
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'cs,sk;q=0.9,en;q=0.8'
      }, extraHeaders || {})
    }, function (res) {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', function (c) { body += c; });
      res.on('end', function () { resolve({ status: res.statusCode, headers: res.headers, body: body }); });
    });
    req.on('timeout', function () { req.destroy(new Error('csfd request timed out')); });
    req.on('error', reject);
    req.end();
  });
}

/* Follows a handful of redirects on the same kept-alive connection/agent. */
async function httpGet(agent, urlObj, extraHeaders, hops) {
  hops = hops || 0;
  const r = await rawRequest(agent, urlObj, extraHeaders);
  if ((r.status === 301 || r.status === 302 || r.status === 303 || r.status === 307 || r.status === 308) && r.headers.location && hops < 3) {
    return httpGet(agent, new URL(r.headers.location, urlObj), extraHeaders, hops + 1);
  }
  return r;
}

function extractJsonScript(html, id) {
  const m = html.match(new RegExp('<script id="' + id + '"[^>]*>([\\s\\S]*?)</script>'));
  if (!m) return null;
  try { return JSON.parse(m[1].trim()); } catch (e) { return null; }
}

/* Mirrors ČSFD's Anubis bot-check client (sha256(randomData + nonce) with
   `difficulty` leading hex zeros) so the rating can still be read. */
function solvePow(randomData, difficulty) {
  const start = Date.now();
  for (let nonce = 0; nonce < POW_MAX_NONCE; nonce++) {
    if ((nonce & 0xFFFF) === 0 && Date.now() - start > POW_TIME_BUDGET_MS) return null;
    const hash = crypto.createHash('sha256').update(randomData + nonce, 'utf8').digest('hex');
    if (/^0+$/.test(hash.slice(0, difficulty))) return { hash: hash, nonce: nonce, elapsedMs: Date.now() - start };
  }
  return null;
}

function cookieHeaderFrom(setCookie) {
  if (!setCookie) return '';
  const arr = Array.isArray(setCookie) ? setCookie : [setCookie];
  return arr.map(function (c) { return c.split(';')[0]; }).join('; ');
}

/* If ČSFD answered with its Anubis proof-of-work challenge page instead of
   the film page, solve it and redeem it on the same connection, then
   refetch — otherwise return the response unchanged. */
async function passAnubisIfNeeded(agent, urlObj, firstResponse) {
  const challengeObj = extractJsonScript(firstResponse.body, 'anubis_challenge');
  if (!challengeObj || !challengeObj.challenge || !challengeObj.rules) return firstResponse;
  const challenge = challengeObj.challenge;
  const rules = challengeObj.rules;
  if (rules.algorithm !== 'fast' && rules.algorithm !== 'slow') return firstResponse;
  const solved = solvePow(challenge.randomData, rules.difficulty);
  if (!solved) return firstResponse;
  const basePrefix = extractJsonScript(firstResponse.body, 'anubis_base_prefix') || '';
  const cookie1 = cookieHeaderFrom(firstResponse.headers['set-cookie']);
  const qs = new URLSearchParams({
    id: challenge.id,
    response: solved.hash,
    nonce: String(solved.nonce),
    redir: urlObj.href,
    elapsedTime: String(solved.elapsedMs)
  });
  const passUrlObj = new URL(basePrefix + '/.within.website/x/cmd/anubis/api/pass-challenge?' + qs.toString(), urlObj);
  /* Must not auto-follow this redirect: the Set-Cookie with the auth token
     sits on the 302 response itself, not on whatever it redirects to. */
  const passResponse = await rawRequest(agent, passUrlObj, { Cookie: cookie1 });
  const cookie2 = cookieHeaderFrom(passResponse.headers['set-cookie']);
  const mergedCookie = [cookie1, cookie2].filter(Boolean).join('; ');
  return httpGet(agent, urlObj, { Cookie: mergedCookie });
}

export default async function handler(req, res) {
  const url = req.query.url;
  let parsed;
  try { parsed = new URL(url || ''); } catch (e) {
    return res.status(400).json({ error: 'invalid url' });
  }
  if (parsed.protocol !== 'https:' || (!parsed.hostname.endsWith('.csfd.cz') && parsed.hostname !== 'csfd.cz')) {
    return res.status(400).json({ error: 'only csfd.cz URLs allowed' });
  }
  const agent = new https.Agent({ keepAlive: true, maxSockets: 1 });
  try {
    let response = await httpGet(agent, parsed, {});
    if (!response.status || response.status >= 500) return res.status(response.status || 502).json({ error: 'csfd returned ' + response.status });
    response = await passAnubisIfNeeded(agent, parsed, response);
    if (!response.status || response.status >= 400) return res.status(response.status || 502).json({ error: 'csfd returned ' + response.status });
    const m = response.body.match(/film-rating-average[^>]*>\s*(\d+)\s*%/);
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate');
    res.json({ rating: m ? parseInt(m[1], 10) : null });
  } catch (e) {
    res.status(500).json({ error: e.message });
  } finally {
    agent.destroy();
  }
}
