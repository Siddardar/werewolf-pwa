"use client";

import MainButton from "@/components/main-button";
import characterMap from "@/public/characters/character_map.json";

import { Player, Role, RoomView } from "@/types/game";

type ResultsViewProps = {
    roomCode: string,
    winner: NonNullable<RoomView['winner']>,
    players: Player[],
    dayCount: number,
    youId?: string,
    onBackToHome: () => void,
};

// The game-over screen. It only shows the results it's given, so the preview
// route can render it with sample data.
export default function ResultsView({ roomCode, winner, players, dayCount, youId, onBackToHome }: ResultsViewProps) {
    const werewolvesWon = winner === 'werewolves';

    // Separate players by team
    const werewolves = players.filter(p => p.role === Role.WEREWOLF);
    const villagers = players.filter(p => p.role !== Role.WEREWOLF);

    return (
        <div className="bg-gray-50 min-h-dvh px-4 py-12 flex flex-col">
            <div className="w-full max-w-md mx-auto space-y-12 flex-1">
                <Header subtitle={`Room ${roomCode} • Day ${dayCount}`} />

                {/* Winner Announcement */}
                <section className="text-center space-y-4">
                    <img
                        src={werewolvesWon ? '/characters/werewolf.png' : '/characters/villager.png'}
                        alt={werewolvesWon ? 'Werewolf' : 'Villager'}
                        className="w-28 h-28 mx-auto object-contain"
                    />
                    <div className="space-y-2">
                        <h2 className="text-3xl font-bold text-black tracking-tight uppercase">
                            {werewolvesWon ? 'Werewolves win' : 'Villagers win'}
                        </h2>
                        <p className="text-gray-500 text-sm">
                            {werewolvesWon
                                ? 'The werewolves have taken over the village.'
                                : 'The villagers have eliminated every werewolf.'}
                        </p>
                    </div>
                </section>

                {/* Teams Revealed */}
                <Team title="Werewolves" players={werewolves} youId={youId} />
                <Team title="Villagers" players={villagers} youId={youId} />
            </div>

            {/* Back to Home Button */}
            <div className="w-full max-w-md mx-auto pt-12 pb-8 flex justify-center">
                <MainButton variant="black" onClick={onBackToHome}>
                    Back to Home
                </MainButton>
            </div>
        </div>
    );
}

export function Header({ subtitle }: { subtitle: string }) {
    return (
        <div className="text-center space-y-3">
            <h1 className="text-4xl font-bold text-black tracking-tight">GAME OVER</h1>
            <div className="w-48 h-0.5 bg-black mx-auto"></div>
            <p className="text-gray-500 text-sm tracking-widest uppercase font-medium">
                {subtitle}
            </p>
        </div>
    );
}

function Team({ title, players, youId }: { title: string, players: Player[], youId?: string }) {
    return (
        <section className="space-y-4">
            <h3 className="text-sm font-bold tracking-widest uppercase text-center text-gray-500">
                {title} ({players.length})
            </h3>
            <div className="space-y-2">
                {players.map((player) => {
                    const character = characterMap[player.role as keyof typeof characterMap];
                    return (
                        <div
                            key={player.id}
                            className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200"
                        >
                            <img
                                src={`/characters/${player.role}.png`}
                                alt={character?.name ?? player.role ?? ''}
                                className={`w-12 h-12 shrink-0 object-contain ${player.isAlive ? '' : 'opacity-40'}`}
                            />
                            <div className="flex-1 min-w-0">
                                <p className={`font-medium truncate ${player.isAlive ? 'text-black' : 'text-gray-400 line-through'}`}>
                                    {player.name}
                                    {player.id === youId && <span className="text-gray-400 font-normal"> (you)</span>}
                                </p>
                                <p className="text-xs text-gray-500 uppercase tracking-wide">
                                    {character?.name ?? player.role}
                                </p>
                            </div>
                            <span className={`text-xs font-bold tracking-widest uppercase ${player.isAlive ? 'text-black' : 'text-gray-400'}`}>
                                {player.isAlive ? 'Alive' : 'Eliminated'}
                            </span>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
