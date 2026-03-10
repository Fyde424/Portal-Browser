// Portal Browser v0.0.2 — browser.js
// iframe-based tab manager with dynamic CORS rule updates

const SEARCH = "https://www.google.com/search?q=";
const NTP    = "__ntp__";

// ── URL helpers ──────────────────────────────────────────────────────────────
function resolveUrl(raw) {
    const s = raw.trim();
    if (!s) return NTP;
    if (s === "about:blank" || s === NTP) return NTP;
    if (/^https?:\/\//i.test(s)) return s;
    // Looks like a domain: has a dot, no spaces, valid TLD pattern
    if (!s.includes(' ') && /^[a-zA-Z0-9\-]+(\.[a-zA-Z]{2,})(\/.*)?$/.test(s)) {
        return 'https://' + s;
    }
    return SEARCH + encodeURIComponent(s);
}

function displayUrl(url) {
    if (!url || url === NTP) return '';
    try {
        const u = new URL(url);
        return u.host + u.pathname + (u.search || '') + (u.hash || '');
    } catch { return url; }
}

function setUrlIcon(url) {
    const el = document.getElementById('urlPre');
    if (!url || url === NTP) { el.textContent = '🔍'; el.style.color = ''; return; }
    if (url.startsWith('https://')) { el.textContent = '🔒'; el.style.color = '#2dd4a0'; return; }
    el.textContent = '⚠️'; el.style.color = '#f4a261';
}

// ── State ────────────────────────────────────────────────────────────────────
let tabs = [];       // { id, url, title, loading, iframe }
let active = null;   // id of active tab
let nextId = 1;

// ── DOM ──────────────────────────────────────────────────────────────────────
const tabBar   = document.getElementById('tabBar');
const newTabBtn= document.getElementById('newTabBtn');
const bBack    = document.getElementById('bBack');
const bFwd     = document.getElementById('bFwd');
const bReload  = document.getElementById('bReload');
const bHome    = document.getElementById('bHome');
const urlInput = document.getElementById('urlInput');
const urlClear = document.getElementById('urlClear');
const content  = document.getElementById('content');
const ntp      = document.getElementById('ntp');
const ntpInput = document.getElementById('ntpInput');
const sDot     = document.getElementById('sDot');
const sTxt     = document.getElementById('sTxt');
const tabCnt   = document.getElementById('tabCnt');

// ── Status ───────────────────────────────────────────────────────────────────
function status(state, msg) {
    sDot.className = state;
    sTxt.textContent = msg;
}

// ── Tab rendering ─────────────────────────────────────────────────────────────
function renderTabs() {
    tabBar.querySelectorAll('.tab').forEach(e => e.remove());
    tabs.forEach(t => {
        const el = document.createElement('div');
        el.className = 'tab' + (t.id === active ? ' active' : '');

        // Icon: loading dot or letter placeholder
        if (t.loading) {
            const dot = document.createElement('div');
            dot.className = 'tab-dot';
            el.appendChild(dot);
        } else {
            const ph = document.createElement('div');
            ph.className = 'tab-icon';
            ph.style.cssText = `background:${t.id === active ? '#7c5cfc':'#252530'};border-radius:3px;display:flex;align-items:center;justify-content:center;font-size:8px;color:#fff;font-weight:700;`;
            ph.textContent = (t.title || 'T')[0].toUpperCase();
            el.appendChild(ph);
        }

        const title = document.createElement('span');
        title.className = 'tab-title';
        title.textContent = t.title || 'New Tab';
        el.appendChild(title);

        const x = document.createElement('button');
        x.className = 'tab-x';
        x.textContent = '×';
        x.addEventListener('click', e => { e.stopPropagation(); closeTab(t.id); });
        el.appendChild(x);

        el.addEventListener('click', () => switchTab(t.id));
        tabBar.insertBefore(el, newTabBtn);
    });

    tabCnt.textContent = `${tabs.length} tab${tabs.length !== 1 ? 's' : ''}`;
}

// ── Tab management ────────────────────────────────────────────────────────────
function createTab(url) {
    url = url || NTP;
    const id  = nextId++;

    const iframe = document.createElement('iframe');
    iframe.className = 'pane';
    // No sandbox attribute — sandbox breaks game SDKs and causes the
    // allow-scripts+allow-same-origin escape warning. Without it the
    // iframe behaves like a real browser tab which is what we want.
    iframe.setAttribute('allow',
        'fullscreen; autoplay; camera; microphone; payment; ' +
        'clipboard-read; clipboard-write; gamepad; gyroscope; ' +
        'accelerometer; magnetometer; xr-spatial-tracking'
    );
    iframe.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:none;';
    content.appendChild(iframe);

    const tab = { id, url: NTP, title: 'New Tab', loading: false, iframe };
    tabs.push(tab);

    switchTab(id);
    if (url !== NTP) navigate(url, id);

    return id;
}

function closeTab(id) {
    const idx = tabs.findIndex(t => t.id === id);
    if (idx === -1) return;
    tabs[idx].iframe.remove();
    tabs.splice(idx, 1);
    if (tabs.length === 0) { createTab(); return; }
    if (active === id) {
        switchTab(tabs[Math.min(idx, tabs.length - 1)].id);
    } else {
        renderTabs();
    }
}

function switchTab(id) {
    active = id;
    tabs.forEach(t => t.iframe.classList.remove('active'));
    ntp.classList.remove('active');

    const t = tabs.find(t => t.id === id);
    if (!t) return;

    if (t.url === NTP) {
        ntp.classList.add('active');
        urlInput.value = '';
        setUrlIcon(null);
        status('', 'New Tab');
        setTimeout(() => ntpInput.focus(), 50);
    } else {
        t.iframe.classList.add('active');
        urlInput.value = displayUrl(t.url);
        setUrlIcon(t.url);
        status(t.loading ? 'loading' : '', t.loading ? 'Loading…' : t.title || t.url);
    }

    // Show/hide clear button
    urlClear.style.display = urlInput.value ? 'block' : 'none';
    renderTabs();
    updateNavBtns();
}

// ── Navigation ────────────────────────────────────────────────────────────────
function navigate(rawUrl, tabId) {
    const url = resolveUrl(rawUrl);
    const id  = tabId != null ? tabId : active;
    const t   = tabs.find(t => t.id === id);
    if (!t) return;

    if (url === NTP) {
        t.url   = NTP;
        t.title = 'New Tab';
        switchTab(id);
        return;
    }

    t.url     = url;
    t.loading = true;
    t.title   = new URL(url).hostname;
    renderTabs();

    if (id === active) {
        ntp.classList.remove('active');
        t.iframe.classList.add('active');
        urlInput.value = displayUrl(url);
        setUrlIcon(url);
        status('loading', `Loading ${new URL(url).hostname}…`);
    }

    t.iframe.src = url;
    setupIframeListeners(t);
}

function setupIframeListeners(t) {
    // We can't get load events reliably cross-origin in iframes
    // but we can listen to the iframe's load event
    t.iframe.onload = () => {
        t.loading = false;

        // Try to get title (will only work same-origin, silently fails cross-origin)
        try {
            const doc = t.iframe.contentDocument;
            if (doc && doc.title) t.title = doc.title;
        } catch(e) {
            // Cross-origin — use hostname as title
            try { t.title = new URL(t.url).hostname; } catch(e2) {}
        }

        if (active === t.id) {
            status('', t.title || t.url);
            updateNavBtns();
        }
        renderTabs();
    };

    t.iframe.onerror = () => {
        t.loading = false;
        if (active === t.id) status('error', `Failed to load ${t.url}`);
        renderTabs();
    };
}

function updateNavBtns() {
    // iframe history navigation isn't accessible cross-origin
    // so we track it manually via a simple history stack per tab
    const t = tabs.find(t => t.id === active);
    bBack.disabled = true;
    bFwd.disabled  = true;
    if (!t || t.url === NTP) return;

    try {
        bBack.disabled = !(t.iframe.contentWindow?.history?.length > 1);
    } catch(e) {}
}

// ── Event listeners ───────────────────────────────────────────────────────────
newTabBtn.addEventListener('click', () => createTab());

bBack.addEventListener('click',   () => {
    const t = tabs.find(t => t.id === active);
    try { t?.iframe.contentWindow.history.back(); } catch(e) {}
});
bFwd.addEventListener('click',    () => {
    const t = tabs.find(t => t.id === active);
    try { t?.iframe.contentWindow.history.forward(); } catch(e) {}
});
bReload.addEventListener('click', () => {
    const t = tabs.find(t => t.id === active);
    if (!t || t.url === NTP) return;
    try { t.iframe.contentWindow.location.reload(); } catch(e) {
        t.iframe.src = t.url; // fallback
    }
});
bHome.addEventListener('click', () => {
    const t = tabs.find(t => t.id === active);
    if (!t) return;
    t.url   = NTP;
    t.title = 'New Tab';
    t.iframe.src = 'about:blank';
    switchTab(active);
});

// URL bar
urlInput.addEventListener('focus', function() {
    this.select();
    urlClear.style.display = this.value ? 'block' : 'none';
});
urlInput.addEventListener('input', function() {
    urlClear.style.display = this.value ? 'block' : 'none';
});
urlInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
        navigate(this.value);
        this.blur();
    }
    if (e.key === 'Escape') {
        const t = tabs.find(t => t.id === active);
        this.value = t ? displayUrl(t.url) : '';
        this.blur();
        urlClear.style.display = this.value ? 'block' : 'none';
    }
});
urlClear.addEventListener('click', () => {
    urlInput.value = '';
    urlClear.style.display = 'none';
    urlInput.focus();
});

// NTP shortcuts
document.querySelectorAll('.sc').forEach(el => {
    el.addEventListener('click', () => navigate(el.dataset.url));
});
ntpInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && ntpInput.value.trim()) {
        navigate(ntpInput.value.trim());
        ntpInput.value = '';
    }
});

// Keyboard shortcuts
document.addEventListener('keydown', e => {
    if (e.ctrlKey && e.key === 't') { e.preventDefault(); createTab(); }
    if (e.ctrlKey && e.key === 'w') { e.preventDefault(); closeTab(active); }
    if (e.ctrlKey && e.key === 'l') { e.preventDefault(); urlInput.focus(); urlInput.select(); }
    if (e.ctrlKey && e.key === 'r') { e.preventDefault(); bReload.click(); }
    if (e.altKey  && e.key === 'ArrowLeft')  { e.preventDefault(); bBack.click(); }
    if (e.altKey  && e.key === 'ArrowRight') { e.preventDefault(); bFwd.click(); }
    if (e.ctrlKey && e.key === 'Tab') {
        e.preventDefault();
        const idx  = tabs.findIndex(t => t.id === active);
        const next = tabs[(idx + 1) % tabs.length];
        if (next) switchTab(next.id);
    }
    if (e.ctrlKey && e.shiftKey && e.key === 'Tab') {
        e.preventDefault();
        const idx  = tabs.findIndex(t => t.id === active);
        const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
        if (prev) switchTab(prev.id);
    }
});

// ── Boot ──────────────────────────────────────────────────────────────────────
createTab(); // Start with new tab page
