"use client";

import { useState, useEffect, ReactNode } from "react";
import Card from "@/components/card";
import MainButton from "@/components/main-button";
import characterMap from "@/public/characters/character_map.json";

import { GamePhase, Player, Role, RoomView } from "@/types/game";

const NIGHT_ROLES: string[] = [Role.WEREWOLF, Role.DOCTOR, Role.SEER];
const SKIP_VOTE = '__skip__';
const NIGHT_BACKGROUND = '#0a0a0a'; // neutral-950

// Light for day, dark for night. Everything else stays the same.
const THEMES = {
    day: {
        page: 'bg-gray-50 text-black',
        muted: 'text-gray-500',
        divider: 'bg-black',
        panel: 'border-gray-200 bg-white',
        row: 'border-gray-200 bg-white',
        rowHover: 'hover:border-gray-400',
        rowSelected: 'border-black bg-black text-white',
        avatar: 'bg-gray-300 text-gray-600',
        avatarSelected: 'bg-gray-700 text-white',
        bar: 'bg-gray-50',
        button: 'black' as const,
    },
    night: {
        page: 'bg-neutral-950 text-white',
        muted: 'text-neutral-400',
        divider: 'bg-white',
        panel: 'border-neutral-800 bg-neutral-900',
        row: 'border-neutral-800 bg-neutral-900',
        rowHover: 'hover:border-neutral-600',
        rowSelected: 'border-white bg-white text-black',
        avatar: 'bg-neutral-700 text-neutral-200',
        avatarSelected: 'bg-neutral-300 text-black',
        bar: 'bg-neutral-950',
        button: 'white' as const,
    },
};

type Theme = (typeof THEMES)[keyof typeof THEMES];

type GameViewProps = {
    room: RoomView,
    timeLeft: number, // seconds
    submitting: boolean,
    onSubmit: (targetId: string | null) => void, // null skips the vote or sleeps
    onPick?: (targetId: string) => void, // werewolves share a pick with the pack
};

// The day and night screen. It only shows the room it's given, so the
// preview route can render it with sample data.
export default function GameView({ room, timeLeft, submitting, onSubmit, onPick }: GameViewProps) {
    // The server remembers submitted actions, so only the unsubmitted
    // selection lives here.
    const [selectedVote, setSelectedVote] = useState<string | null>(null);

    // Clear the selection whenever a new phase starts
    const phaseKey = `${room.currentPhase}-${room.dayCount}`;
    useEffect(() => {
        setSelectedVote(null);
    }, [phaseKey]);

    // Match the page edges and the browser bar to the phase, so no light
    // strip shows around the dark night screen
    const isNight = room.currentPhase === GamePhase.NIGHT;
    useEffect(() => {
        const themeColor = document.querySelector('meta[name="theme-color"]');
        const defaultColor = themeColor?.getAttribute('content') ?? '';

        document.documentElement.style.background = isNight ? NIGHT_BACKGROUND : '';
        document.body.style.background = isNight ? NIGHT_BACKGROUND : '';
        if (isNight) themeColor?.setAttribute('content', NIGHT_BACKGROUND);

        return () => {
            document.documentElement.style.background = '';
            document.body.style.background = '';
            themeColor?.setAttribute('content', defaultColor);
        };
    }, [isNight]);

    const theme = isNight ? THEMES.night : THEMES.day;
    const { players, you: currentPlayer } = room;
    const character = characterMap[currentPlayer.role as keyof typeof characterMap];
    const hasNightAction = NIGHT_ROLES.includes(currentPlayer.role);
    const nameOf = (id: string | null) => players.find(p => p.id === id)?.name;
    const targetName = nameOf(currentPlayer.actionTarget);
    const deadPlayers = players.filter(p => !p.isAlive);
    const isWerewolf = currentPlayer.role === Role.WEREWOLF;
    const fellowWerewolves = isWerewolf
        ? players.filter(p => p.role === Role.WEREWOLF && p.id !== currentPlayer.id)
        : [];
    const pack = currentPlayer.pack ?? [];

    // A werewolf's pick lives on the server so the pack can see it
    const sharesPick = isNight && isWerewolf;
    const selected = selectedVote ?? (sharesPick ? currentPlayer.pick : null);

    const handleSelect = (playerId: string) => {
        setSelectedVote(playerId);
        if (sharesPick) onPick?.(playerId);
    };

    // Which pack members picked a player, with a check once they confirm
    const packTags = (playerId: string) => pack
        .filter(member => member.targetId === playerId)
        .map(member => `${member.name}${member.confirmed ? ' ✓' : ''}`);

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    // Players this role can pick. Day votes can't target yourself.
    const getValidTargets = (): Player[] => {
        const alive = players.filter(p => p.isAlive);
        if (!isNight) return alive.filter(p => p.id !== currentPlayer.id);

        switch (currentPlayer.role) {
            case Role.WEREWOLF:
                return alive.filter(p => p.id !== currentPlayer.id && p.role !== Role.WEREWOLF);
            case Role.SEER:
                return alive.filter(p => p.id !== currentPlayer.id);
            case Role.DOCTOR:
                return alive;
            default:
                return [];
        }
    };

    const canChoose = currentPlayer.isAlive && !currentPlayer.hasActed && (!isNight || hasNightAction);
    const mustSleep = currentPlayer.isAlive && !currentPlayer.hasActed && isNight && !hasNightAction;

    const actionPrompt = !isNight ? 'Vote to eliminate'
        : currentPlayer.role === Role.WEREWOLF ? 'Choose who to attack'
        : currentPlayer.role === Role.DOCTOR ? 'Choose who to protect'
        : 'Choose who to investigate';

    // What the player sees after acting
    const renderConfirmation = () => {
        if (!isNight) {
            return (
                <Notice theme={theme} title="Vote submitted">
                    {targetName ? `You voted for ${targetName}.` : 'You skipped the vote.'}
                </Notice>
            );
        }
        if (!hasNightAction) {
            return <Notice theme={theme} title="You're asleep">Wait for the night to end.</Notice>;
        }

        const seerResult = currentPlayer.seerResult;
        return (
            <Notice theme={theme} title="Action submitted">
                {isWerewolf && `You chose to attack ${targetName}.`}
                {isWerewolf && pack.map(member => (
                    <span key={member.id} className="block pt-1">
                        {member.name}: {member.targetId ? `${member.confirmed ? 'confirmed' : 'picked'} ${nameOf(member.targetId)}` : 'still choosing'}
                    </span>
                ))}
                {currentPlayer.role === Role.DOCTOR && `You are protecting ${targetName}.`}
                {currentPlayer.role === Role.SEER && seerResult && (
                    <span className="block pt-2 text-lg font-bold">
                        {nameOf(seerResult.targetId)} {seerResult.isWerewolf ? 'is a werewolf' : 'is not a werewolf'}
                    </span>
                )}
            </Notice>
        );
    };

    const sectionLabel = `text-sm font-bold tracking-widest uppercase text-center ${theme.muted}`;

    return (
        <div className={`${theme.page} min-h-dvh px-4 pt-12 flex flex-col transition-colors duration-700`}>
            <div className="w-full max-w-md mx-auto flex-1 space-y-10 pb-10">
                {/* Header */}
                <header className="text-center space-y-3">
                    <h1 className="text-4xl font-bold tracking-tight uppercase">
                        {isNight ? 'Night' : 'Day'} {room.dayCount}
                    </h1>
                    <div className={`w-48 h-0.5 mx-auto transition-colors duration-700 ${theme.divider}`}></div>
                    <p className={`text-sm tracking-widest uppercase font-medium ${theme.muted}`}>
                        {isNight ? 'Close your eyes' : 'Discuss and vote'}
                    </p>
                </header>

                {/* Timer */}
                <section className="text-center">
                    <div className={`text-6xl font-bold tabular-nums tracking-tight ${timeLeft <= 10 ? 'text-red-500' : ''}`}>
                        {formatTime(timeLeft)}
                    </div>
                    <p className={`mt-2 text-xs font-bold tracking-widest uppercase ${theme.muted}`}>
                        Time remaining
                    </p>
                </section>

                {/* Player's role, hidden during the day */}
                <section className="space-y-4">
                    <h2 className={sectionLabel}>Your role</h2>
                    <Card
                        image={`/characters/${currentPlayer.role}.png`}
                        title={character?.name ?? currentPlayer.role}
                        description={character?.description ?? ''}
                        selectable={false}
                        selected={false}
                        flipped={!isNight}
                    />
                    <p className={`text-xs text-center ${theme.muted}`}>
                        {!isNight ? 'Your card is hidden during the day'
                            : fellowWerewolves.length > 0 ? `Your pack: ${fellowWerewolves.map(p => p.name).join(', ')}`
                            : ' '}
                    </p>
                </section>

                {/* Vote or night action */}
                <section className="space-y-4">
                    {!currentPlayer.isAlive ? (
                        <Notice theme={theme} title="You were eliminated">
                            You can watch, but you can&apos;t vote or act.
                        </Notice>
                    ) : currentPlayer.hasActed ? (
                        <>
                            {renderConfirmation()}
                            <p className={`text-xs text-center tracking-widest uppercase ${theme.muted}`}>
                                Waiting for other players
                            </p>
                        </>
                    ) : mustSleep ? (
                        <Notice theme={theme} title="You have no night action">
                            Tap Sleep so the night can end early.
                        </Notice>
                    ) : (
                        <>
                            <h2 className={sectionLabel}>{actionPrompt}</h2>
                            <div className="space-y-2">
                                {getValidTargets().map((player) => (
                                    <PlayerRow
                                        key={player.id}
                                        theme={theme}
                                        name={player.name}
                                        tags={sharesPick ? packTags(player.id) : []}
                                        selected={selected === player.id}
                                        onClick={() => handleSelect(player.id)}
                                    />
                                ))}
                                {!isNight && (
                                    <PlayerRow
                                        theme={theme}
                                        name="Skip vote"
                                        initial="–"
                                        selected={selected === SKIP_VOTE}
                                        onClick={() => handleSelect(SKIP_VOTE)}
                                    />
                                )}
                            </div>
                            {sharesPick && pack.length > 0 && (
                                <p className={`text-xs text-center ${theme.muted}`}>
                                    Your pack sees your pick. If your votes split evenly, the target is chosen at random.
                                </p>
                            )}
                        </>
                    )}
                </section>

                {/* Dead Players List */}
                {deadPlayers.length > 0 && (
                    <section className="space-y-4">
                        <h2 className={sectionLabel}>Eliminated</h2>
                        <div className="space-y-2">
                            {deadPlayers.map((player) => (
                                <PlayerRow key={player.id} theme={theme} name={player.name} eliminated />
                            ))}
                        </div>
                    </section>
                )}
            </div>

            {/* Submit Button, pinned to the bottom of the screen */}
            {((canChoose && selected) || mustSleep) && (
                <div className={`sticky bottom-0 -mx-4 px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] transition-colors duration-700 ${theme.bar}`}>
                    <div className="flex justify-center">
                        <MainButton
                            variant={theme.button}
                            onClick={() => onSubmit(mustSleep || selected === SKIP_VOTE ? null : selected)}
                            disabled={submitting}
                        >
                            {mustSleep ? 'Sleep' : !isNight ? (selected === SKIP_VOTE ? 'Skip Vote' : 'Submit Vote') : 'Confirm'}
                        </MainButton>
                    </div>
                </div>
            )}
        </div>
    );
}

function PlayerRow({ theme, name, initial, tags = [], selected = false, eliminated = false, onClick }: {
    theme: Theme,
    name: string,
    initial?: string,
    tags?: string[],
    selected?: boolean,
    eliminated?: boolean,
    onClick?: () => void
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={!onClick}
            className={`w-full flex items-center gap-3 p-4 rounded-lg border text-left transition-colors duration-200 ${
                selected ? theme.rowSelected : `${theme.row} ${onClick ? `${theme.rowHover} cursor-pointer` : 'cursor-default'}`
            }`}
        >
            <span className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-sm font-bold ${
                selected ? theme.avatarSelected : theme.avatar
            }`}>
                {initial ?? name.charAt(0).toUpperCase()}
            </span>
            <span className={`font-medium ${eliminated ? `line-through ${theme.muted}` : ''}`}>
                {name}
            </span>
            {tags.length > 0 && (
                <span className="ml-auto text-xs font-bold tracking-widest uppercase opacity-60 text-right">
                    {tags.join(', ')}
                </span>
            )}
        </button>
    );
}

function Notice({ theme, title, children }: { theme: Theme, title: string, children: ReactNode }) {
    return (
        <div className={`rounded-lg border p-5 text-center space-y-1 transition-colors duration-700 ${theme.panel}`}>
            <p className="text-sm font-bold tracking-widest uppercase">{title}</p>
            <p className={`text-sm ${theme.muted}`}>{children}</p>
        </div>
    );
}
