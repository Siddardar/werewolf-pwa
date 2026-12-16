'use client';

import { useCallback, useEffect, useState } from "react";
import { api, ApiError, getSession } from "@/lib/api";
import { RoomView } from "@/types/game";

const POLL_MS = 3000;

// Keeps the room in sync with the server by polling, refreshing when the
// screen turns back on, and refreshing again the moment the phase timer ends.
export function useRoom(roomCode: string) {
    const [room, setRoom] = useState<RoomView | null>(null);
    const [error, setError] = useState<ApiError | null>(null);
    const [clockOffset, setClockOffset] = useState(0); // server clock minus device clock
    const [now, setNow] = useState(() => Date.now());

    const applyRoom = useCallback((view: RoomView) => {
        setRoom(view);
        setClockOffset(view.serverTime - Date.now());
        setError(null);
    }, []);

    const refresh = useCallback(async () => {
        const session = getSession(roomCode);
        if (!session) {
            setError(new ApiError(401, 'You are not in this room'));
            return;
        }
        try {
            applyRoom(await api.getRoom(session));
        } catch (e) {
            if (e instanceof ApiError) setError(e);
        }
    }, [roomCode, applyRoom]);

    useEffect(() => {
        refresh();

        const onVisible = () => {
            if (document.visibilityState === 'visible') refresh();
        };
        const interval = setInterval(onVisible, POLL_MS);
        document.addEventListener('visibilitychange', onVisible);

        return () => {
            clearInterval(interval);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [refresh]);

    const phaseEndsAt = room?.phaseEndsAt;
    useEffect(() => {
        if (!phaseEndsAt) return;

        const tick = setInterval(() => setNow(Date.now()), 250);
        const msLeft = phaseEndsAt - (Date.now() + clockOffset);
        const phaseEnd = setTimeout(refresh, Math.max(0, msLeft) + 250);

        return () => {
            clearInterval(tick);
            clearTimeout(phaseEnd);
        };
    }, [phaseEndsAt, clockOffset, refresh]);

    const timeLeft = phaseEndsAt ? Math.max(0, Math.ceil((phaseEndsAt - (now + clockOffset)) / 1000)) : 0;

    return { room, error, timeLeft, refresh, applyRoom };
}
