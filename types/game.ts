export enum Role {
  VILLAGER = 'villager',
  WEREWOLF = 'werewolf',
  SEER = 'seer',
  DOCTOR = 'doctor',
  WITCH = 'witch',
  DRUNK = 'drunk',

  WAITING = 'waiting' // Used for players who are not assigned a role yet
}

export enum GameState {
  WAITING = 'waiting',
  IN_PROGRESS = 'in_progress',
  FINISHED = 'finished'
}

export enum GamePhase {
  LOBBY = 'lobby',
  NIGHT = 'night',
  DAY = 'day',
  GAME_OVER = 'game_over'
}

export interface GameSettings {
  roles: Partial<Record<Role, number>>;
  dayTime: number; // in seconds
  nightTime: number; // in seconds
}

export interface Player {
  id: string; // userName
  name: string;
  isAlive: boolean;
  isHost: boolean;
  role?: Role; // only sent for yourself, fellow werewolves, or after the game ends
}

// A fellow werewolf's choice, shown to the rest of the pack at night
export interface PackMember {
  id: string;
  name: string;
  targetId: string | null;
  confirmed: boolean;
}

export interface CurrentPlayer extends Player {
  role: Role;
  hasActed: boolean; // whether you voted or acted this phase
  actionTarget: string | null; // who you voted for or targeted; null if you skipped
  pick: string | null; // werewolves: your current pick, before confirming
  pack: PackMember[] | null; // werewolves at night: the rest of the pack
  seerResult: { targetId: string, isWerewolf: boolean } | null;
}

// The room as the server shows it to one player
export interface RoomView {
  roomCode: string;
  gameState: GameState;
  currentPhase: GamePhase;
  dayCount: number;
  phaseEndsAt: number | null; // epoch ms, server clock
  serverTime: number; // epoch ms, server clock
  settings: GameSettings;
  winner: 'villagers' | 'werewolves' | null;
  players: Player[];
  you: CurrentPlayer;
}
