// Portal Browser - Background Service Worker

chrome.action.onClicked.addListener(() => {
    chrome.windows.create({
        url: chrome.runtime.getURL("browser.html"),
        type: "popup",
        width: 1280,
        height: 900
    });
});

async function applySessionRules() {
    const existing = await chrome.declarativeNetRequest.getSessionRules();
    await chrome.declarativeNetRequest.updateSessionRules({
        removeRuleIds: existing.map(r => r.id),
        addRules: [
            // Rule 10 — remove request headers that trigger strict CORS handling
            {
                id: 10,
                priority: 100,
                action: {
                    type: "modifyHeaders",
                    requestHeaders: [
                        { header: "origin",         operation: "remove" },
                        { header: "sec-fetch-site", operation: "remove" },
                        { header: "sec-fetch-mode", operation: "remove" },
                        { header: "sec-fetch-dest", operation: "remove" }
                    ]
                },
                condition: {
                    urlFilter: "*",
                    resourceTypes: [
                        "sub_frame", "xmlhttprequest", "websocket",
                        "script", "stylesheet", "image", "font", "media", "other"
                    ]
                }
            },
            // Rule 11 — remove cookies so no request ever carries credentials
            {
                id: 11,
                priority: 101,
                action: {
                    type: "modifyHeaders",
                    requestHeaders: [
                        { header: "cookie", operation: "remove" }
                    ]
                },
                condition: {
                    urlFilter: "*",
                    resourceTypes: [
                        "sub_frame", "xmlhttprequest", "websocket"
                    ]
                }
            }
        ]
    });
    console.log("[Portal] Session rules applied");
}

applySessionRules();
