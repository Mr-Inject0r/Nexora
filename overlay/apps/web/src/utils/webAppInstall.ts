/*
Copyright 2026 MatrixChat contributors

SPDX-License-Identifier: AGPL-3.0-only
*/

interface InstallPrompt extends Event {
    prompt(): Promise<unknown>;
}

type InstallMethod = "prompt" | "ios" | "mac" | null;
const subscribers = new Set<() => void>();
let pending: InstallPrompt | undefined;
let installed = false;

/** Safari also reports standalone launches through navigator.standalone. */
export function isStandalone(): boolean {
    return (
        window.matchMedia("(display-mode: standalone)").matches ||
        ("standalone" in navigator && navigator.standalone === true)
    );
}

function notify(): void {
    for (const callback of subscribers) callback();
}

// The browser may offer installation before React or the login screen has loaded.
window.addEventListener("beforeinstallprompt", (event) => {
    if (window.electron || isStandalone() || !("prompt" in event) || typeof event.prompt !== "function") return;
    event.preventDefault();
    pending = event as InstallPrompt;
    notify();
});

window.addEventListener("appinstalled", () => {
    pending = undefined;
    installed = true;
    notify();
});

/** Listen for the browser making installation available or completing it. */
export function subscribeToInstall(callback: () => void): () => void {
    subscribers.add(callback);
    const mode = window.matchMedia("(display-mode: standalone)");
    mode.addEventListener("change", callback);
    return () => {
        subscribers.delete(callback);
        mode.removeEventListener("change", callback);
    };
}

/** Select a browser-provided install prompt or the Apple installation instructions. */
export function getInstallMethod(): InstallMethod {
    if (installed || window.electron || isStandalone()) return null;
    if (pending) return "prompt";
    if (!window.isSecureContext) return null;
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
    if (/Macintosh/.test(ua) && /Version\/\d+.*Safari/.test(ua)) return "mac";
    return null;
}

/** Consume the single-use prompt in the original click handler to preserve user activation. */
export async function promptInstall(): Promise<void> {
    const event = pending;
    if (!event || installed || isStandalone()) return;
    pending = undefined;
    notify();
    await event.prompt();
}
