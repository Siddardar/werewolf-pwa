'use client';

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api, saveSession } from "@/lib/api";

import RoleTile from "@/components/role-tile";
import Input from "@/components/input";
import MainButton from "@/components/main-button";
import characterMap from "../../../public/characters/character_map.json";

// useSearchParams needs a Suspense boundary for the page to prerender
export default function Page() {
    return (
        <Suspense>
            <Settings />
        </Suspense>
    );
}

function Settings() {
    const router = useRouter();
    const searchParams = useSearchParams();
    
    // Get data from URL params
    const hostName = searchParams.get('host') || '';
    const charactersParam = searchParams.get('characters') || '';
    const selectedCharacters = charactersParam ? charactersParam.split(',') : [];
    
    // State for character quantities
    const [characterQuantities, setCharacterQuantities] = useState<Record<string, number>>({});
    const [dayTimeMinutes, setDayTimeMinutes] = useState("5");
    const [nightTimeMinutes, setNightTimeMinutes] = useState("2");
    const [creating, setCreating] = useState(false);
    
    // Initialize quantities to 1 for all selected characters
    useEffect(() => {
        const initialQuantities: Record<string, number> = {};
        selectedCharacters.forEach(char => {
            initialQuantities[char] = 1;
        });
        setCharacterQuantities(initialQuantities);
    }, []);
    
    const handleQuantityChange = (characterKey: string, quantity: number) => {
        if (quantity > 0) {
            setCharacterQuantities(prev => ({
                ...prev,
                [characterKey]: quantity
            }));
        }
    };
    
    const totalRoles = selectedCharacters.reduce((sum, key) => sum + (characterQuantities[key] ?? 1), 0);

    const handleCreateGame = async () => {
        const dayTime = Number(dayTimeMinutes);
        const nightTime = Number(nightTimeMinutes);

        if (dayTimeMinutes.trim() === "" || !(dayTime > 0)) {
            alert("Please enter day time in minutes");
            return;
        }

        if (nightTimeMinutes.trim() === "" || !(nightTime > 0)) {
            alert("Please enter night time in minutes");
            return;
        }
        
        const gameSettings = {
            roles: characterQuantities,
            dayTime: Math.round(dayTime * 60), // Backend expects seconds
            nightTime: Math.round(nightTime * 60) // Backend expects seconds
        };

        setCreating(true);
        try {
            const { token, room } = await api.createRoom(hostName, gameSettings);
            saveSession({ roomCode: room.roomCode, token });
            router.push(`/game-room/${room.roomCode}`);
        } catch (error) {
            alert((error as Error).message);
            setCreating(false);
        }
    };
    
    return (
        <div className="bg-gray-50 min-h-dvh px-4 pt-12 flex flex-col">
            <div className="w-full max-w-2xl mx-auto space-y-12 flex-1 pb-8">
                {/* Header */}
                <div className="text-center space-y-3 relative">
                    {/* Back Button */}
                    <button 
                        onClick={() => router.back()}
                        className="cursor-pointer absolute left-0 top-2 text-gray-600 hover:text-black transition-colors duration-200"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    
                    <h1 className="text-3xl font-bold text-black tracking-tight mt-5">GAME SETTINGS</h1>
                    <div className="w-48 h-0.5 bg-black mx-auto"></div>
                    <p className="text-gray-500 text-sm tracking-widest uppercase font-medium">
                        Configure quantities and timing
                    </p>
                </div>

                {/* Host Info */}
                <p className="text-center text-sm tracking-widest uppercase text-gray-500">
                    Host <span className="font-bold text-black">{hostName}</span>
                </p>

                {/* Character Quantities */}
                <div className="space-y-6">
                    <div className="text-center space-y-1">
                        <h2 className="text-sm font-bold tracking-widest uppercase text-gray-500">
                            Character Quantities ({totalRoles})
                        </h2>
                        <p className="text-gray-400 text-xs">
                            Players without a role become villagers.
                        </p>
                    </div>
                    
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {selectedCharacters.map((key) => {
                            const character = characterMap[key as keyof typeof characterMap];
                            if (!character) return null;
                            const quantity = characterQuantities[key] ?? 1;
                            
                            return (
                                <RoleTile
                                    key={key}
                                    image={character.image}
                                    title={character.name}
                                    description={character.description}
                                >
                                    <div className="mt-4 flex items-center justify-center gap-4">
                                        <StepperButton
                                            label={`Fewer ${character.name}`}
                                            disabled={quantity <= 1}
                                            onClick={() => handleQuantityChange(key, quantity - 1)}
                                        >
                                            −
                                        </StepperButton>
                                        <span className="text-xl font-bold text-black min-w-[1.5rem] text-center tabular-nums">
                                            {quantity}
                                        </span>
                                        <StepperButton
                                            label={`More ${character.name}`}
                                            onClick={() => handleQuantityChange(key, quantity + 1)}
                                        >
                                            +
                                        </StepperButton>
                                    </div>
                                </RoleTile>
                            );
                        })}
                    </div>
                </div>

                {/* Time Settings */}
                <div className="space-y-6">
                    <div className="text-center">
                        <h2 className="text-sm font-bold tracking-widest uppercase text-gray-500">
                            Time Settings
                        </h2>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-2xl mx-auto">
                        <div>
                            <Input
                                label="DAY TIME (MINUTES)"
                                placeholder="Enter day time in min"
                                value={dayTimeMinutes}
                                onChange={(e) => setDayTimeMinutes(e.target.value)}
                            />
                        </div>
                        <div>
                            <Input
                                label="NIGHT TIME (MINUTES)"
                                placeholder="Enter night time in min"
                                value={nightTimeMinutes}
                                onChange={(e) => setNightTimeMinutes(e.target.value)}
                            />
                        </div>
                    </div>
                </div>

            </div>

            {/* Create Game Button, pinned to the bottom of the screen */}
            <div className="sticky bottom-0 -mx-4 px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] bg-gray-50 flex justify-center">
                <MainButton
                    variant="black"
                    onClick={handleCreateGame}
                    disabled={creating}
                >
                    Create Game
                </MainButton>
            </div>
        </div>
    );
}

function StepperButton({ label, disabled = false, onClick, children }: {
    label: string,
    disabled?: boolean,
    onClick: () => void,
    children: React.ReactNode
}) {
    return (
        <button
            type="button"
            aria-label={label}
            disabled={disabled}
            onClick={onClick}
            className="w-9 h-9 flex items-center justify-center rounded-full border border-gray-300 text-black text-lg leading-none transition-colors hover:border-black disabled:opacity-30 disabled:hover:border-gray-300 cursor-pointer disabled:cursor-not-allowed"
        >
            {children}
        </button>
    );
}
