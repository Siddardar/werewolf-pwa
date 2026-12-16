"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";

import { GameState } from "@/types/game";
import { api, clearSession, getSession } from "@/lib/api";
import { useRoom } from "@/hooks/useRoom";
import { useWakeLock } from "@/hooks/useWakeLock";
import GameView from "./game-view";

export default function GamePage() {
    const router = useRouter();
    const params = useParams();

    // Get room code from URL params
    const roomCode = params.roomCode as string;

    const { room, error, timeLeft, refresh, applyRoom } = useRoom(roomCode);
    const [submitting, setSubmitting] = useState(false);

    // Keep the screen on so phones don't lock during discussion
    useWakeLock();

    useEffect(() => {
        if (error?.status === 401 || error?.status === 404) {
            console.error('Failed to get room info:', error.message);
            clearSession();
            router.push('/join-game');
        }
    }, [error, router]);

    const gameState = room?.gameState;
    useEffect(() => {
        if (gameState === GameState.FINISHED) {
            router.push(`/game-room/${roomCode}/game-over`);
        } else if (gameState === GameState.WAITING) {
            router.push(`/game-room/${roomCode}`);
        }
    }, [gameState, roomCode, router]);

    if (!room || room.gameState !== GameState.IN_PROGRESS) {
        return (
            <div className="bg-gray-50 min-h-dvh flex items-center justify-center px-4">
                <div className="text-center space-y-4">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto"></div>
                    <p className="text-gray-500 text-sm tracking-widest uppercase font-medium">
                        Loading room {roomCode}
                    </p>
                </div>
            </div>
        );
    }

    const submitAction = async (targetId: string | null) => {
        const session = getSession(roomCode);
        if (room.you.hasActed || submitting || !session) return;

        setSubmitting(true);
        try {
            applyRoom(await api.submitAction(session, targetId));
        } catch (e) {
            alert((e as Error).message);
            refresh();
        } finally {
            setSubmitting(false);
        }
    };

    // Share a werewolf's pick with the pack. If it fails, such as when the
    // night just ended, the next refresh shows the real state.
    const pickTarget = async (targetId: string) => {
        const session = getSession(roomCode);
        if (!session) return;
        try {
            applyRoom(await api.pickTarget(session, targetId));
        } catch {
            refresh();
        }
    };

    return (
        <GameView
            room={room}
            timeLeft={timeLeft}
            submitting={submitting}
            onSubmit={submitAction}
            onPick={pickTarget}
        />
    );
}
