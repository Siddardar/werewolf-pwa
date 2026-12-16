import { GameSettings, RoomView } from "@/types/game";

const API_URL = process.env.NEXT_PUBLIC_SERVER || 'http://localhost:8787';
const SESSION_KEY = 'gameSession';

// Saved on the device so a player can reload or come back after their screen locks
export type Session = {
    roomCode: string,
    token: string
}

export class ApiError extends Error {
    constructor(public status: number, message: string) {
        super(message);
    }
}

async function request<T>(method: 'GET' | 'POST', path: string, options: { token?: string, body?: unknown } = {}): Promise<T> {
    let res: Response;
    try {
        res = await fetch(`${API_URL}${path}`, {
            method,
            headers: {
                ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
                ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
            },
            body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        });
    } catch {
        throw new ApiError(0, 'Could not reach the game server');
    }

    if (res.status === 204) return undefined as T;

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new ApiError(res.status, data.error ?? 'Something went wrong');
    }
    return data as T;
}

type JoinResponse = { token: string, room: RoomView };

export const api = {
    createRoom: (userName: string, gameSettings: GameSettings) =>
        request<JoinResponse>('POST', '/rooms', { body: { userName, gameSettings } }),

    joinRoom: (roomCode: string, userName: string) =>
        request<JoinResponse>('POST', `/rooms/${roomCode}/join`, { body: { userName } }),

    getRoom: (session: Session) =>
        request<RoomView>('GET', `/rooms/${session.roomCode}`, { token: session.token }),

    startGame: (session: Session) =>
        request<RoomView>('POST', `/rooms/${session.roomCode}/start`, { token: session.token, body: {} }),

    // Werewolves share a pick with the pack before confirming. null clears it.
    pickTarget: (session: Session, targetId: string | null) =>
        request<RoomView>('POST', `/rooms/${session.roomCode}/pick`, { token: session.token, body: { targetId } }),

    // targetId is null to skip the day vote, or to sleep through a night with no ability
    submitAction: (session: Session, targetId: string | null) =>
        request<RoomView>('POST', `/rooms/${session.roomCode}/action`, { token: session.token, body: { targetId } }),

    leaveRoom: (session: Session) =>
        request<void>('POST', `/rooms/${session.roomCode}/leave`, { token: session.token, body: {} }),
};

// Each tab keeps its own session in sessionStorage, so several players can
// share one browser while testing. localStorage keeps the latest session so a
// phone can rejoin after the browser closes the tab.
export function saveSession(session: Session) {
    const value = JSON.stringify(session);
    sessionStorage.setItem(SESSION_KEY, value);
    localStorage.setItem(SESSION_KEY, value);
}

// Returns the saved session only if it belongs to this room
export function getSession(roomCode: string): Session | null {
    const tabSession = readSession(sessionStorage, roomCode);
    if (tabSession) return tabSession;

    // A new tab adopts the device's latest session for this room
    const deviceSession = readSession(localStorage, roomCode);
    if (deviceSession) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(deviceSession));
    }
    return deviceSession;
}

function readSession(storage: Storage, roomCode: string): Session | null {
    try {
        const session = JSON.parse(storage.getItem(SESSION_KEY) ?? 'null') as Session | null;
        return session?.roomCode === roomCode && session.token ? session : null;
    } catch {
        return null;
    }
}

export function clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
}
