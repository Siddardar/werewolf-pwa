"use client";

import { useRouter, useParams } from "next/navigation";
import MainButton from "@/components/main-button";

import { GameState } from "@/types/game";
import { clearSession } from "@/lib/api";
import { useRoom } from "@/hooks/useRoom";
import ResultsView, { Header } from "./results-view";

export default function GameOverPage() {
    const router = useRouter();
    const params = useParams();

    const roomCode = params.roomCode as string;

    // The server keeps the finished game, so results survive a reload
    const { room, error } = useRoom(roomCode);
    const gameResults = room?.gameState === GameState.FINISHED && room.winner
        ? { winner: room.winner, players: room.players, dayCount: room.dayCount }
        : null;
    const loading = !gameResults && !error;

    const handleBackToHome = () => {
        // Clear game session data
        clearSession();
        router.push('/');
    };

    if (loading) {
        return (
            <div className="bg-gray-50 min-h-dvh px-4 flex items-center justify-center">
                <div className="text-center space-y-4">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto"></div>
                    <p className="text-gray-500 text-sm tracking-widest uppercase font-medium">Loading results</p>
                </div>
            </div>
        );
    }

    if (!gameResults) {
        return (
            <div className="bg-gray-50 min-h-dvh px-4 py-12 flex flex-col">
                <div className="w-full max-w-md mx-auto space-y-16 flex-1">
                    <Header subtitle="No game data found" />
                    <p className="text-gray-500 text-sm text-center">
                        This game has ended and its results have expired.
                    </p>
                </div>

                <div className="w-full max-w-md mx-auto pb-8 flex justify-center">
                    <MainButton variant="white" onClick={handleBackToHome}>
                        Back to Home
                    </MainButton>
                </div>
            </div>
        );
    }

    return (
        <ResultsView
            roomCode={roomCode}
            winner={gameResults.winner}
            players={gameResults.players}
            dayCount={gameResults.dayCount}
            youId={room?.you.id}
            onBackToHome={handleBackToHome}
        />
    );
}
