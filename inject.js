// Portal Browser - inject.js
(function() {
    if (window.__portalInjected) return;
    window.__portalInjected = true;

    // ── Early patch for XHR and fetch to prevent credentials
    const OrigXHR = window.XMLHttpRequest;
    function PatchedXHR() {
        const xhr = new OrigXHR();
        Object.defineProperty(xhr, 'withCredentials', { get: () => false, set: () => {}, configurable: true });
        return xhr;
    }
    Object.setPrototypeOf(PatchedXHR, OrigXHR);
    PatchedXHR.prototype = OrigXHR.prototype;
    window.XMLHttpRequest = PatchedXHR;

    const origFetch = window.fetch;
    window.fetch = function(input, init) {
        return origFetch.call(this, input, { ...(init || {}), credentials: "omit" });
    };

    // ── Standard TCF v2 API stub
    if (typeof window.__tcfapi !== 'function') {
        window.__tcfapi = function(command, version, callback, parameter) {
            var args = arguments;
            if (!args.length) {
                return window.__tcfapi.a || [];
            }
            if (command === 'ping') {
                if (typeof callback === 'function') {
                    callback({
                        gdprApplies: false,
                        cmpLoaded: false,
                        cmpStatus: 'stub'
                    }, true);
                }
            } else {
                window.__tcfapi.a = window.__tcfapi.a || [];
                window.__tcfapi.a.push(args);
            }
        };
    }

    // ── Standard USP API stub
    if (typeof window.__uspapi !== 'function') {
        window.__uspapi = function() {
            var args = arguments;
            if (!args.length) {
                return window.__uspapi.a || [];
            }
            if (args[0] === 'ping') {
                if (typeof args[2] === 'function') {
                    args[2]({ cmpLoaded: false, cmpStatus: 'stub' }, true);
                }
            } else {
                window.__uspapi.a = window.__uspapi.a || [];
                window.__uspapi.a.push(args);
            }
        };
    }

    // ── Standard GPP API stub
    if (typeof window.__gpp !== 'function') {
        window.__gpp = function() {
            var args = arguments;
            if (!args.length) {
                return window.__gpp.events || [];
            }
            if (args[0] === 'ping') {
                if (typeof args[1] === 'function') {
                    args[1]({ 
                        gppVersion: '1.0', 
                        cmpStatus: 'stub', 
                        cmpDisplayStatus: 'hidden', 
                        signalStatus: 'not ready', 
                        supportedAPIs: ['2:tcfeuv2', '5:tcfcav1', '6:uspv1'] 
                    }, true);
                }
            } else if (args[0] === 'addEventListener') {
                window.__gpp.events = window.__gpp.events || [];
                window.__gpp.events.push(args);
            } else {
                window.__gpp.queue = window.__gpp.queue || [];
                window.__gpp.queue.push(args);
            }
        };
    }

    // ── Analytics stubs
    window.ga = window.ga || function() {};
    window.gtag = window.gtag || function() {};
    window.dataLayer = window.dataLayer || [];
    window._gaq = window._gaq || { push: function() {} };

    // ── Smart Frame Spoofing ──
    // This perfectly isolates the portal environment inside the tab.
    // Level 1 (e.g. poki.com) sees itself as top.
    // Level 2+ (e.g. game.com) sees Level 1 as top.
    try {
        if (window !== window.top) {
            // Find Level 1 (the immediate child of the real window.top)
            let level1 = window;
            while (level1.parent !== window.top) {
                level1 = level1.parent;
            }

            if (window === level1) {
                // We are Level 1 (Portal)
                Object.defineProperty(window, "top", { get: () => window, configurable: true });
                Object.defineProperty(window, "parent", { get: () => window, configurable: true });
                Object.defineProperty(window, "frameElement", { get: () => null, configurable: true });
            } else {
                // We are Level 2+ (Game or Ad)
                Object.defineProperty(window, "top", { get: () => level1, configurable: true });
            }
        }
    } catch (e) {}

    // ── Clean up iframe attributes to prevent console warnings
    const origSetAttr = HTMLIFrameElement.prototype.setAttribute;
    HTMLIFrameElement.prototype.setAttribute = function(name, value) {
        if (name && name.toLowerCase() === "sandbox") {
            value = "allow-scripts allow-same-origin allow-forms allow-popups allow-modals allow-downloads allow-pointer-lock allow-presentation";
        }
        if (name && name.toLowerCase() === "allow") {
            // Remove unrecognized features that cause warnings in the console
            value = value.replace(/focus-without-user-activation[; ]?/gi, '')
                         .replace(/monetization[; ]?/gi, '');
        }
        return origSetAttr.call(this, name, value);
    };

    Object.defineProperty(HTMLIFrameElement.prototype, 'sandbox', {
        get: () => "",
        set: () => {},
        configurable: true
    });

    // Remove dynamically added sandbox attribute
    new MutationObserver(muts => {
        for (const m of muts) {
            for (const n of m.addedNodes) {
                if (n.tagName === "IFRAME" && n.hasAttribute("sandbox")) {
                    n.removeAttribute("sandbox");
                }
            }
        }
    }).observe(document.documentElement, { childList: true, subtree: true });

})();
