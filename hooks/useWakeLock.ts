'use client';

import { useEffect } from "react";

// Keeps the screen on while the page is open. The browser drops the lock when
// the page is hidden, so it is requested again when the page comes back.
export function useWakeLock() {
    useEffect(() => {
        let lock: WakeLockSentinel | null = null;

        const request = async () => {
            if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
            try {
                lock = await navigator.wakeLock.request('screen');
            } catch {
                // Not allowed right now, such as in low-power mode
            }
        };

        request();
        document.addEventListener('visibilitychange', request);

        return () => {
            document.removeEventListener('visibilitychange', request);
            lock?.release();
        };
    }, []);
}
