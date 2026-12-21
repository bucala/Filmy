/* AUTO-SPLIT from app.js. Shared state/functions live on the S namespace. */
import { S } from './state.js';
import { buildCorePayload, buildLivePayload, mergeSyncPayloads } from './lib/sync-helpers.js';

S.ghSetStatus = function ghSetStatus(msg, type) {
  var el = document.getElementById('ghSyncStatus');
  if (el) { el.textContent = msg; el.className = 'sync-status ' + (type || 'info'); }
  var mb = document.getElementById('mainPullStatus');
  var mt = document.getElementById('mainPullStatusText');
  var ep = document.getElementById('emptyPullStatus');
  if (mt) mt.textContent = msg;
  if (ep) ep.textContent = msg;
  if (mb) {
    if (type === 'ok') {
      var bar = document.getElementById('mainPullBar');
      if (bar) bar.style.width = '100%';
      setTimeout(function(){
        mb.classList.add('hidden');
        if (bar) bar.style.width = '0%';
        /* bar is in flow now */
      }, 1400);
    } else if (type === 'err') {
      mb.classList.remove('hidden');
      mb.style.borderBottomColor = '#e05555';
      /* bar is in flow now */
      setTimeout(function(){
        mb.classList.add('hidden');
        mb.style.borderBottomColor = '';
        /* bar is in flow now */
      }, 3500);
    } else {
      mb.classList.remove('hidden');
      mb.style.borderBottomColor = '';
      /* bar is in flow now */
    }
  }
};

S.ghPullProgress = function ghPullProgress(pct) {
  var bar = document.getElementById('mainPullBar');
  if (bar) bar.style.width = pct + '%';
};

S.ghHeaders = function ghHeaders(token = S.ghToken) {
  return {
    'Authorization': 'Bearer ' + token,
    'Accept':        'application/vnd.github.v3+json',
    'Content-Type':  'application/json'
  };
};

S.ghApiFileUrl = function ghApiFileUrl() {
  return 'https://api.github.com/repos/' + S.GH_REPO + '/contents/' + S.GH_FILE + '?ref=' + S.GH_BRANCH;
};

S.ghContentsUrl = function ghContentsUrl(path) {
  return 'https://api.github.com/repos/' + S.GH_REPO + '/contents/' + path;
};

S.ghEncodeB64 = function ghEncodeB64(str) {
  return btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, function (_, p1) {
    return String.fromCharCode(parseInt(p1, 16));
  }));
};

S.ghLoadEtags = function ghLoadEtags() {
  try { return JSON.parse(localStorage.getItem(S.GH_ETAG_KEY) || '{}') || {}; } catch (e) { return {}; }
};

S.ghGetEtag = function ghGetEtag(path) { return S.ghLoadEtags()[path] || null; };

S.ghSetEtag = function ghSetEtag(path, etag) {
  if (!etag) return;
  var m = S.ghLoadEtags(); m[path] = etag;
  try { localStorage.setItem(S.GH_ETAG_KEY, JSON.stringify(m)); } catch (e) {}
};

// Keep HTTP status separate from the message: 403 is not always a rate limit.
S.ghRequestError = async function ghRequestError(response, token) {
  var status = response.status;
  var limited = status === 429 || (status === 403 && (response.headers.get('X-RateLimit-Remaining') === '0' || response.headers.get('Retry-After')));
  var message = status === 401 ? 'GitHub odmietol token (401). Zadaj nový token na zápis.'
    : limited ? 'GitHub obmedzil počet požiadaviek. Skús uloženie neskôr.'
    : status === 403 ? 'GitHub odmietol zápis alebo prístup (403). Skontroluj Contents: Read and write pre bucala/Filmy a pravidlá vetvy.'
    : status === 404 ? 'Repozitár alebo súbor nie je dostupný. Skontroluj výber repozitára v tokene.'
    : 'GitHub požiadavka zlyhala (HTTP ' + status + ').';
  if (!token && !limited) message = 'Verejné dáta sa nepodarilo načítať (HTTP ' + status + '). Skontroluj dostupnosť repozitára.';
  var error = new Error(message);
  error.status = status;
  error.limited = !!limited;
  return error;
};

S.ghGetSha = async function ghGetSha(path, token = S.ghToken) {
  var r = await fetch(S.ghContentsUrl(path) + '?ref=' + encodeURIComponent(S.GH_BRANCH), {
    headers: S.ghHeaders(token), cache: 'no-store', credentials: 'omit'
  });
  if (r.status === 404) return null;
  if (!r.ok) throw await S.ghRequestError(r, token);
  var file = await r.json();
  if (!file.sha) throw new Error('GitHub nevrátil SHA súboru. Zápis bol zastavený.');
  return file.sha;
};

S.ghPutFile = async function ghPutFile(path, jsonStr, retried = false, token = S.ghToken) {
  var sha = await S.ghGetSha(path, token);
  var body = {
    message: 'FilmDB sync ' + new Date().toISOString().slice(0, 10) + ' (' + path + ')',
    content: S.ghEncodeB64(jsonStr), branch: S.GH_BRANCH
  };
  if (sha) body.sha = sha;
  var response = await fetch(S.ghContentsUrl(path), {
    method: 'PUT', headers: S.ghHeaders(token), body: JSON.stringify(body), credentials: 'omit'
  });
  if (response.ok) return response.json();
  if ((response.status === 409 || response.status === 422) && !retried) {
    await new Promise(resolve => setTimeout(resolve, 1200));
    return S.ghPutFile(path, jsonStr, true, token);
  }
  throw await S.ghRequestError(response, token);
};

S.ghPush = function ghPush() {
  if (!S.ghToken || S._ghWriteBlocked) { S.ghSetStatus('Pre uloženie zadaj a over token na zápis v nastaveniach. Čítanie token nepotrebuje.', 'err'); return Promise.resolve(false); }
  if (S.ghPushInProgress) { S.scheduleAutoPush('busy'); return S._ghPushPromise || Promise.resolve(false); }
  if (!S.all || !S.all.length) {
    S.ghSetStatus('Žiadne dáta na uloženie. Najprv importuj alebo načítaj.', 'err');
    S.toast('Databáza je prázdna');
    return Promise.resolve(false);
  }

  var token = S.ghToken;
  var revision = S.getSyncRevision();
  var movieCount = S.all.length;
  // Split model: data.json = core (movies + collections),
  //              data-live.json = liveCache (ratings/posters/trailers).
  var coreJson = JSON.stringify(buildCorePayload({
    movies: S.all,
    favourites: Array.from(S.favs),
    watchlist: Array.from(S.wl),
    watched: Array.from(S.watched),
    watchedDates: S.watchedDates
  }), null, 2);
  var liveJson = JSON.stringify(buildLivePayload(S.liveCache), null, 2);
  S.ghPushInProgress = true;
  S._syncEpoch++; // Any pull started before this upload now has an older snapshot.
  S.ghSetStatus('Pripravujem ' + movieCount + ' filmov na upload...', 'info');

  // Core first (small, critical). If the live write fails afterwards, the
  // movie list + collections are already safely saved and liveCache is
  // re-derivable from TMDB — so a partial failure never loses user data.
  S.ghSetStatus('Nahrávam dáta (1/2)…', 'info');
  S._ghPushPromise = S.ghPutFile(S.GH_FILE, coreJson, false, token)
    .then(function () {
      // A completed core write confirms this exact library, not edits made
      // while the request was running. Even a later media failure is safe.
      S.acknowledgeSync(revision);
      try { localStorage.removeItem(S.GH_ETAG_KEY); } catch (e) {}
      S.ghSetStatus('Nahrávam hodnotenia (2/2)…', 'info');
      return S.ghPutFile(S.GH_LIVE_FILE, liveJson, false, token);
    })
    .then(function () {
      var ts = new Date().toLocaleTimeString('sk');
      var pending = S.getSyncRevision();
      S.ghSetStatus('✓ Uložené ' + ts + ' · ' + movieCount + ' filmov' +
        (pending ? ' · Novšie lokálne zmeny ešte čakajú na uloženie.' : ''), 'ok');
      S.toast(pending ? 'Snapshot uložený na GitHub. Novšie zmeny ešte čakajú.' : 'Databáza uložená na GitHub!');
      if (pending) S.scheduleAutoPush('newer-changes');
      return true;
    })
    .catch(function (e) {
      if ((e.status === 401 || (e.status === 403 && !e.limited)) && token === S.ghToken) {
        S._ghWriteBlocked = true;
        if (S.autoPushTimer) clearTimeout(S.autoPushTimer);
        S.autoPushTimer = null;
        try { sessionStorage.removeItem(S.GH_KEY); } catch { /* Memory-only mode. */ }
        if (e.status === 401) S.ghToken = '';
        S.ghRefreshTokenControls();
      }
      S.ghSetStatus('Uloženie zlyhalo: ' + e.message + ' Lokálne dáta zostávajú v zariadení.', 'err');
      return false;
    })
    .finally(function () {
      S.ghPushInProgress = false;
      S._ghPushPromise = null;
    });
  return S._ghPushPromise;
};

// Public data must never depend on the write token. Let the browser's HTTP
// cache revalidate raw GitHub responses; manual If-None-Match is not CORS-safe
// on this host and API ETags cannot be reused for raw content.
S.ghFetchFile = async function ghFetchFile(path) {
  var url = 'https://raw.githubusercontent.com/' + S.GH_REPO + '/' +
    encodeURIComponent(S.GH_BRANCH) + '/' + path;
  var response = await fetch(url, { cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (response.status === 404) return { status: 404 };
  if (!response.ok) throw await S.ghRequestError(response);
  return { status: 200, payload: await response.json() };
};

S.ghPull = function ghPull(options) {
  if (S._ghPullRunning) return S._ghPullPromise || Promise.resolve(false);
  if (S.ghPushInProgress) {
    S.ghSetStatus('Prebieha ukladanie na GitHub. Načítanie skús po dokončení.', 'info');
    return Promise.resolve(false);
  }
  var pullRevision = S.getSyncRevision();
  if (pullRevision && !(options && options.confirmedRevision === pullRevision)) {
    var keep = function () {
      S.ghSetStatus('Lokálne zmeny čakajú na uloženie. Najprv ich ulož na GitHub; načítanie ich neprepíše.', 'err');
      return false;
    };
    if (!options || options.manual !== true) return Promise.resolve(keep());
    return S.confirmDialog(
      'Lokálne zmeny ešte nie sú uložené na GitHub a načítanie ich nahradí. ' +
      'Ak ich chceš zachovať, zruš načítanie a použi Uložiť na GitHub alebo Export JSON.',
      { title: 'Nahradiť lokálne dáta verziou z GitHubu?', ok: 'Nahradiť', danger: true }
    ).then(function (confirmed) {
      // The answer covers only the changes that existed when it was asked.
      return confirmed ? S.ghPull({ confirmedRevision: pullRevision }) : keep();
    });
  }
  S._ghPullRunning = true;
  var pullEpoch = S._syncEpoch;
  S.ghPullProgress(10);
  S.ghSetStatus('Načítavam z GitHubu…', 'info');

  var hasNewerLocalState = function () {
    return S.ghPushInProgress || S.getSyncRevision() !== pullRevision || S._syncEpoch !== pullEpoch;
  };
  var keepLocalState = function () {
    S.ghSetStatus('Lokálne dáta sa počas načítania zmenili. Staršia odpoveď z GitHubu ich neprepíše.', 'err');
    return false;
  };

  var ghPullAttempt = function (attempt) {
    // Public raw downloads use HTTP cache revalidation without any credentials.
    var hasLocalMovies = !!(S.all && S.all.length && !pullRevision);
    return Promise.all([S.ghFetchFile(S.GH_FILE, hasLocalMovies), S.ghFetchFile(S.GH_LIVE_FILE, hasLocalMovies)])
      .then(function (res) {
        if (hasNewerLocalState()) return keepLocalState();
        var coreRes = res[0], liveRes = res[1];

        if (coreRes.status === 404) {
          S.ghSetStatus('data.json ešte neexistuje — najprv ulož (Push).', 'err');
          return false;
        }

        var coreUnchanged = coreRes.status === 304;
        var liveUnchanged = liveRes.status === 304 || liveRes.status === 404;
        if (coreUnchanged && liveUnchanged) {
          S.ghPullProgress(100);
          S.ghSetStatus('✓ Už aktuálne — nič sa nezmenilo', 'ok');
          return true;
        }

        S.ghPullProgress(40);
        // At least one file changed → ensure full content for any that answered 304.
        var needCore = coreRes.status === 200 ? Promise.resolve(coreRes) : S.ghFetchFile(S.GH_FILE, false);
        var needLive = liveRes.status === 200 ? Promise.resolve(liveRes)
          : (liveRes.status === 404 ? Promise.resolve({ status: 404 }) : S.ghFetchFile(S.GH_LIVE_FILE, false));

        return Promise.all([needCore, needLive]).then(function (full) {
          if (hasNewerLocalState()) return keepLocalState();
          var core = full[0].payload || {};
          var live = (full[1] && full[1].payload) ? full[1].payload : null;
          var merged = mergeSyncPayloads(core, live);

          if (!merged.movies || !merged.movies.length) {
            S.ghSetStatus('Súbor data.json je prázdny — najprv ulož (Push).', 'err');
            return false;
          }

          // Rescue posters from baked-in / current data
          var bakedMap = {};
          try {
            buildMovies().forEach(function (m) { if (m.poster_thumb && m.poster_thumb.length > 10) bakedMap[m.num] = m.poster_thumb; });
          } catch (e) {}
          S.all.forEach(function (m) { if (m.poster_thumb && m.poster_thumb.length > 10) bakedMap[m.num] = m.poster_thumb; });
          merged.movies.forEach(function (m) { if ((!m.poster_thumb || m.poster_thumb.length < 10) && bakedMap[m.num]) m.poster_thumb = bakedMap[m.num]; });

          S.ghPullProgress(60);
          // Persist the critical movie list before applying or caching the
          // response. A failed save must not look like a durable successful pull.
          var previousMovies = S.all;
          S.all = merged.movies;
          var moviesSaved = S.saveMovies({ synced: true });
          if (!moviesSaved) {
            S.all = previousMovies;
            S.ghSetStatus('Načítané filmy sa nepodarilo uložiť do prehliadača. Uvoľni lokálne úložisko.', 'err');
            return false;
          }
          Object.assign(S.liveCache, merged.liveCache || {});
          var liveSaved = S.saveLiveCache();
          var synced = { synced: true };
          S.favs = new Set(merged.favourites); var favsSaved = S.safeSave(S.FK, JSON.stringify(merged.favourites), synced);
          S.wl = new Set(merged.watchlist); var wlSaved = S.safeSave(S.WK, JSON.stringify(merged.watchlist), synced);
          S.watched = new Set(merged.watched); var watchedSaved = S.safeSave(S.VK, JSON.stringify(merged.watched), synced);
          S.watchedDates = merged.watchedDates || {}; var datesSaved = S.safeSave(S.VDK, JSON.stringify(S.watchedDates), synced);

          S.all.forEach(function (m) {
            if ((!m.poster_thumb || m.poster_thumb.length < 10) && S.liveCache[m.id] && S.liveCache[m.id].posterUrl) {
              m.poster_thumb = S.liveCache[m.id].posterUrl;
            }
          });

          // Persist ETags only after a fully successful apply.
          var fullySaved = liveSaved && favsSaved && wlSaved && watchedSaved && datesSaved;
          if (fullySaved) {
            S.acknowledgeSync(pullRevision);
            if (full[0].etag) S.ghSetEtag(S.GH_FILE, full[0].etag);
            if (full[1] && full[1].etag) S.ghSetEtag(S.GH_LIVE_FILE, full[1].etag);
          }

          S.ghPullProgress(80);
          var ts2 = new Date().toLocaleTimeString('sk');
          S.buildFuse();
          S.renderAll();
          S.ghPullProgress(100);
          S.ghSetStatus(fullySaved ? '✓ Načítané ' + ts2 + ' · ' + S.all.length + ' filmov' :
            'Filmy načítané, ale časť kolekcií alebo hodnotení sa neuložila. Uvoľni lokálne úložisko.', fullySaved ? 'ok' : 'err');
          if (fullySaved) S.toast('Databáza načítaná z GitHubu!');
          return fullySaved;
        });
      })
      .catch(function (e) {
        if (hasNewerLocalState()) return keepLocalState();
        var msg = (e && e.message) ? e.message : String(e);
        if (e.limited || e.status === 401 || e.status === 403) {
          S.ghSetStatus(msg, 'err');
        } else if (attempt < 2) {
          S.ghSetStatus('Opakujem pokus ' + (attempt + 1) + '/2…', 'info');
          return new Promise(function (resolve) { setTimeout(resolve, 3000); })
            .then(function () {
              return hasNewerLocalState() ? keepLocalState() : ghPullAttempt(attempt + 1);
            });
        } else {
          S.ghSetStatus('Chyba: ' + msg, 'err');
        }
        return false;
      });
  };
  S._ghPullPromise = ghPullAttempt(0).finally(function () {
    S._ghPullRunning = false;
    S._ghPullPromise = null;
  });
  return S._ghPullPromise;
};

S.ghRefreshTokenControls = function ghRefreshTokenControls() {
  var input = document.getElementById('ghTokenInp');
  var status = document.getElementById('ghTokenSt');
  if (input) {
    input.value = '';
    input.placeholder = S.ghToken ? 'Token aktívny do zatvorenia karty' : 'Token iba na zápis';
  }
  if (status) {
    status.textContent = S._ghWriteBlocked ? 'Zápis pozastavený. Skontroluj token a znovu ho over.'
      : S.ghToken ? '✓ Token overený · do zatvorenia karty' : 'Čítanie funguje bez tokenu.';
    status.className = 'sett-key-st' + (S._ghWriteBlocked ? ' err' : S.ghToken ? ' ok' : '');
  }
};

S.initGhSync = function initGhSync() {
  // Old permanent tokens are deliberately not activated or migrated silently.
  try { localStorage.removeItem(S.GH_KEY); } catch { /* Storage may be disabled. */ }
  try { S.ghToken = sessionStorage.getItem(S.GH_KEY) || ''; } catch { S.ghToken = ''; }
  S._ghWriteBlocked = false;
  S.ghRefreshTokenControls();
  if (S.getSyncRevision()) S.scheduleAutoPush('pending-after-reload');
};

S.validateGhToken = async function validateGhToken(token) {
  // Validate credentials and access to the actual data, not just /user.
  // Read access cannot prove write scope: PUT still checks Contents: write.
  var response = await fetch(S.ghApiFileUrl(), {
    headers: S.ghHeaders(token), cache: 'no-store', credentials: 'omit'
  });
  if (!response.ok) throw await S.ghRequestError(response, token);
};

S.saveGhToken = async function saveGhToken() {
  var input = document.getElementById('ghTokenInp');
  var status = document.getElementById('ghTokenSt');
  var candidate = input.value.trim();
  var request = S._ghTokenRequest = (S._ghTokenRequest || 0) + 1;
  input.value = '';
  if (!candidate) {
    S.ghToken = '';
    S._ghWriteBlocked = false;
    if (S.autoPushTimer) clearTimeout(S.autoPushTimer);
    S.autoPushTimer = null;
    try { sessionStorage.removeItem(S.GH_KEY); localStorage.removeItem(S.GH_KEY); } catch { /* Memory-only mode. */ }
    S.ghRefreshTokenControls();
    return true;
  }
  if (status) { status.textContent = 'Overujem token…'; status.className = 'sett-key-st'; }
  try {
    await S.validateGhToken(candidate);
    if (request !== S._ghTokenRequest) return false;
    S.ghToken = candidate;
    S._ghWriteBlocked = false;
    try { sessionStorage.setItem(S.GH_KEY, candidate); } catch { /* Keep in memory if storage is unavailable. */ }
    try { localStorage.removeItem(S.GH_KEY); } catch { /* Storage may be disabled. */ }
    S.ghRefreshTokenControls();
    S.toast('Token overený pre túto kartu.');
    if (S.getSyncRevision()) S.scheduleAutoPush('token-verified');
    return true;
  } catch (error) {
    if (request !== S._ghTokenRequest) return false;
    if (status) {
      status.textContent = error.status ? error.message : 'Token sa nepodarilo overiť. Skontroluj pripojenie a skús znova.';
      status.className = 'sett-key-st err';
    }
    return false;
  }
};

S.autoCheckGitHub = function autoCheckGitHub() {
  if (S.all.length > 0) return;
  // If autoPull is enabled, init() already scheduled a ghPull — don't double-fetch.
  if (S.autoPull) return;
  S.toast('Žiadne lokálne dáta. Načítavam z GitHubu...');
  S._autoPullTimer = setTimeout(function() { S._autoPullTimer = null; S.ghPull(); }, 600);
};

S.scheduleAutoPush = function scheduleAutoPush(reason) {
  if (!S.ghToken || S._ghWriteBlocked || S.prefs.autoPush === false) return;
  // Legacy recovery may contain only a small part of the remote library.
  // Keep it local until the user explicitly chooses a push or replacement.
  if (S.needsRecoveredLibraryReview()) return;
  if (S.autoPushTimer) clearTimeout(S.autoPushTimer);
  S.autoPushTimer = setTimeout(function() {
    S.autoPushTimer = null;
    if (!S.ghToken || S._ghWriteBlocked || S.needsRecoveredLibraryReview()) return;
    if (S.ghPushInProgress) { S.scheduleAutoPush('deferred'); return; }
    if (S.all && S.all.length) S.ghPush();
  }, 5000);
};
