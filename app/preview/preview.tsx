"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { GamePhase, GameState, Player, Role, RoomView } from "@/types/game";
import GameView from "../game-room/[roomCode]/game/game-view";
import ResultsView from "../game-room/[roomCode]/game-over/results-view";

const PHASE_SECONDS = 90;

// Sam is always the player viewing the screen. Ana is the other werewolf.
const ROLES: Record<string, Role> = {
    Sam: Role.VILLAGER,
    Ana: Role.WEREWOLF,
    Ben: Role.DOCTOR,
    Cal: Role.SEER,
    Dee: Role.VILLAGER,
    Eli: Role.VILLAGER,
};

type RoomOptions = {
    phase: GamePhase,
    role: Role,
    dayCount?: number,
    dead?: string[],
    you?: Partial<RoomView['you']>,
};

function makeRoom({ phase, role, dayCount = 1, dead = [], you = {} }: RoomOptions): RoomView {
    const roles: Record<string, Role> = { ...ROLES, Sam: role };
    const players: Player[] = Object.keys(roles).map(name => ({
        id: name,
        name,
        isAlive: !dead.includes(name),
        isHost: name === 'Sam',
        // The server only sends your own role and, to werewolves, the pack's
        ...(name === 'Sam' || (role === Role.WEREWOLF && roles[name] === Role.WEREWOLF) ? { role: roles[name] } : {}),
    }));

    return {
        roomCode: 'PREV13',
        gameState: GameState.IN_PROGRESS,
        currentPhase: phase,
        dayCount,
        phaseEndsAt: null,
        serverTime: 0,
        settings: { roles: { werewolf: 2, doctor: 1, seer: 1 }, dayTime: 300, nightTime: 120 },
        winner: null,
        players,
        you: {
            ...players[0],
            role,
            hasActed: false,
            actionTarget: null,
            pick: null,
            pack: null,
            seerResult: null,
            ...you,
        },
    };
}

const resultPlayers = (deadNames: string[]): Player[] =>
    Object.entries(ROLES).map(([name, role]) => ({
        id: name,
        name,
        role: name === 'Sam' ? Role.WEREWOLF : role,
        isAlive: !deadNames.includes(name),
        isHost: name === 'Sam',
    }));

type Scenario =
    | { id: string, label: string, room: RoomView }
    | { id: string, label: string, results: { winner: 'villagers' | 'werewolves', players: Player[], dayCount: number } };

const SCENARIOS: Scenario[] = [
    { id: 'night-werewolf', label: 'Night: werewolf, pack picked Ben', room: makeRoom({ phase: GamePhase.NIGHT, role: Role.WEREWOLF, you: { pack: [{ id: 'Ana', name: 'Ana', targetId: 'Ben', confirmed: false }] } }) },
    { id: 'night-werewolf-confirmed', label: 'Night: werewolf, pack confirmed', room: makeRoom({ phase: GamePhase.NIGHT, role: Role.WEREWOLF, you: { pick: 'Cal', pack: [{ id: 'Ana', name: 'Ana', targetId: 'Ben', confirmed: true }] } }) },
    { id: 'night-werewolf-done', label: 'Night: werewolf submitted', room: makeRoom({ phase: GamePhase.NIGHT, role: Role.WEREWOLF, you: { hasActed: true, actionTarget: 'Ben', pick: 'Ben', pack: [{ id: 'Ana', name: 'Ana', targetId: 'Ben', confirmed: false }] } }) },
    { id: 'night-doctor', label: 'Night: doctor choosing', room: makeRoom({ phase: GamePhase.NIGHT, role: Role.DOCTOR }) },
    { id: 'night-seer-done', label: 'Night: seer result', room: makeRoom({ phase: GamePhase.NIGHT, role: Role.SEER, you: { hasActed: true, actionTarget: 'Ana', seerResult: { targetId: 'Ana', isWerewolf: true } } }) },
    { id: 'night-villager', label: 'Night: villager (Sleep button)', room: makeRoom({ phase: GamePhase.NIGHT, role: Role.VILLAGER, dayCount: 2, dead: ['Eli'] }) },
    { id: 'night-asleep', label: 'Night: villager asleep', room: makeRoom({ phase: GamePhase.NIGHT, role: Role.VILLAGER, dayCount: 2, dead: ['Eli'], you: { hasActed: true } }) },
    { id: 'night-dead', label: 'Night: eliminated player', room: makeRoom({ phase: GamePhase.NIGHT, role: Role.VILLAGER, dayCount: 2, dead: ['Sam', 'Eli'] }) },
    { id: 'day-vote', label: 'Day: voting', room: makeRoom({ phase: GamePhase.DAY, role: Role.VILLAGER, dead: ['Eli'] }) },
    { id: 'day-voted', label: 'Day: vote submitted', room: makeRoom({ phase: GamePhase.DAY, role: Role.VILLAGER, dead: ['Eli'], you: { hasActed: true, actionTarget: 'Cal' } }) },
    { id: 'day-skipped', label: 'Day: vote skipped', room: makeRoom({ phase: GamePhase.DAY, role: Role.VILLAGER, dead: ['Eli'], you: { hasActed: true } }) },
    { id: 'day-dead', label: 'Day: eliminated player', room: makeRoom({ phase: GamePhase.DAY, role: Role.VILLAGER, dayCount: 2, dead: ['Sam', 'Eli'] }) },
    { id: 'over-villagers', label: 'Game over: villagers win', results: { winner: 'villagers', players: resultPlayers(['Sam', 'Ana', 'Eli']), dayCount: 3 } },
    { id: 'over-werewolves', label: 'Game over: werewolves win', results: { winner: 'werewolves', players: resultPlayers(['Ben', 'Cal', 'Eli']), dayCount: 4 } },
];

export default function Preview() {
    const [scenarioId, setScenarioId] = useState(SCENARIOS[0].id);
    const [room, setRoom] = useState<RoomView | null>(null);
    const [timeLeft, setTimeLeft] = useState(PHASE_SECONDS);

    const scenario = SCENARIOS.find(s => s.id === scenarioId)!;

    // Restart the scenario and its countdown whenever a new one is picked
    useEffect(() => {
        setRoom('room' in scenario ? scenario.room : null);
        setTimeLeft(PHASE_SECONDS);
    }, [scenario]);

    useEffect(() => {
        const tick = setInterval(() => setTimeLeft(t => (t <= 0 ? PHASE_SECONDS : t - 1)), 1000);
        return () => clearInterval(tick);
    }, []);

    // Pretend the server accepted the pick or action
    const handlePick = (targetId: string) => {
        setRoom(r => r && { ...r, you: { ...r.you, pick: targetId } });
    };

    const handleSubmit = (targetId: string | null) => {
        setRoom(r => r && {
            ...r,
            you: {
                ...r.you,
                hasActed: true,
                actionTarget: targetId,
                pick: r.you.role === Role.WEREWOLF ? targetId : r.you.pick,
                seerResult: r.you.role === Role.SEER && targetId
                    ? { targetId, isWerewolf: ROLES[targetId] === Role.WEREWOLF }
                    : r.you.seerResult,
            },
        });
    };

    return (
        <>
            <div className="bg-white border-b border-gray-200 px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                <span className="font-bold tracking-widest uppercase text-xs text-gray-500">Preview</span>
                <select
                    value={scenarioId}
                    onChange={(e) => setScenarioId(e.target.value)}
                    className="border border-gray-300 rounded px-2 py-1 text-black bg-white"
                >
                    {SCENARIOS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
                <Link href="/create-game" className="text-gray-600 underline">Character selection</Link>
                <Link href="/create-game/settings?host=Sam&characters=werewolf,doctor,seer" className="text-gray-600 underline">Settings</Link>
            </div>

            {'results' in scenario ? (
                <ResultsView
                    roomCode="PREV13"
                    winner={scenario.results.winner}
                    players={scenario.results.players}
                    dayCount={scenario.results.dayCount}
                    youId="Sam"
                    onBackToHome={() => setScenarioId(SCENARIOS[0].id)}
                />
            ) : room && (
                <GameView key={scenarioId} room={room} timeLeft={timeLeft} submitting={false} onSubmit={handleSubmit} onPick={handlePick} />
            )}
        </>
    );
}
