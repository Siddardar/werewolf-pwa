"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import RoleTile from "@/components/role-tile";
import Input from "@/components/input";
import MainButton from "@/components/main-button";
import characterMap from "../../public/characters/character_map.json";


export default function Page() {
    const router = useRouter();
    const [hostName, setHostName] = useState("");
    const [selectedCharacters, setSelectedCharacters] = useState<string[]>(["werewolf"]);

    const handleCardSelect = (cardId: string) => {
        // Prevent deselecting werewolf
        if (cardId === "werewolf") {
            return;
        }
        
        setSelectedCharacters(prev => {
            if (prev.includes(cardId)) {
                // Remove if already selected
                return prev.filter(id => id !== cardId);
            } else {
                // Add if not selected
                return [...prev, cardId];
            }
        });
    };

    const hasName = hostName.trim() !== "";
    const hasExtraRole = selectedCharacters.length > 1;

    const handleCreateGame = () => {
        if (!hasName || !hasExtraRole) return;
        
        // Navigate to settings page with URL parameters
        const params = new URLSearchParams({
            host: hostName.trim(),
            characters: selectedCharacters.join(',')
        });
        
        router.push(`/create-game/settings?${params.toString()}`);
    };

    return (
        <div className="bg-gray-50 min-h-dvh px-4 pt-12 flex flex-col">
            <div className="w-full max-w-2xl mx-auto space-y-12 flex-1 pb-8">
                {/* Header */}
                <div className="text-center space-y-3 relative">
                    {/* Back Button */}
                    <button 
                        onClick={() => router.push('/')}
                        className="cursor-pointer absolute left-0 top-2 text-gray-600 hover:text-black transition-colors duration-200"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    
                    <h1 className="text-4xl font-bold text-black tracking-tight mt-5">CREATE GAME</h1>
                    <div className="w-48 h-0.5 bg-black mx-auto"></div>
                    <p className="text-gray-500 text-sm tracking-widest uppercase font-medium">
                        Configure your werewolf experience
                    </p>
                </div>

                {/* Host Name Input */}
                <div className="max-w-sm mx-auto">
                    <Input 
                        label="HOST NAME"
                        placeholder="Enter your name"
                        value={hostName}
                        onChange={(e) => setHostName(e.target.value)}
                    />
                </div>

                {/* Character Selection */}
                <div className="space-y-6">
                    <div className="text-center space-y-1">
                        <h2 className="text-sm font-bold tracking-widest uppercase text-gray-500">
                            Characters ({selectedCharacters.length})
                        </h2>
                        <p className="text-gray-400 text-xs">
                            Tap to add or remove. Players without a role become villagers.
                        </p>
                    </div>
                    
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {Object.entries(characterMap).map(([key, character]) => (
                            <RoleTile
                                key={key}
                                image={character.image}
                                title={character.name}
                                description={character.description}
                                badge={key === "werewolf" ? "Required" : undefined}
                                selected={selectedCharacters.includes(key)}
                                onClick={() => handleCardSelect(key)}
                            />
                        ))}
                    </div>
                </div>
            </div>

            {/* Next Button, pinned to the bottom of the screen */}
            <div className="sticky bottom-0 -mx-4 px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] bg-gray-50 flex flex-col items-center gap-2">
                <MainButton
                    variant="black"
                    onClick={handleCreateGame}
                    disabled={!hasName || !hasExtraRole}
                >
                    Game Settings
                </MainButton>
                <p className="text-gray-400 text-xs h-4">
                    {!hasName ? 'Enter your name to continue' : !hasExtraRole ? 'Add at least one more character' : ''}
                </p>
            </div>
        </div>
    );
}
