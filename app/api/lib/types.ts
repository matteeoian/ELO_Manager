export enum FieldPosition {
    Sinistra = 'Sinistra',
    Destra = 'Destra',
    Indifferente = 'Indifferente',
}

export enum TournamentType {
    TorneOtto = "TorneOtto 30'",
}

export interface Player {
    id: string;
    name: string;
    surname: string;
    position: FieldPosition;
    initialElo: number;
    currentElo: number;
}

export interface Match {
    id: string;
    date: string;
    team1: [string, string];
    team2: [string, string];
    sets: SetScore[];
    winner: 'team1' | 'team2';
    tournamentId?: string;
}

export interface SetScore {
    team1: number;
    team2: number;
}

export interface Tournament {
    id: string;
    name: string;
    type: TournamentType;
    date: string;
    club: string;
    matchIds: string[];
}

export interface EloHistoryEntry {
    eventId: string;
    playerId: string;
    eloBefore: number;
    eloAfter: number;
    delta: number;
    date: string;
    type: 'match' | 'manual' | 'tournament';
}

export interface RankingEntry extends Player {
    rank: number;
    matchesPlayed: number;
    matchesWon: number;
    gamesWon: number;
    gamesLost: number;
    winPercentage: number;
    lastDelta: number | null;
}

export interface TournamentStandingEntry {
    team: [Player, Player];
    teamId: string;
    points: number;
    gamesWon: number;
    gamesLost: number;
    gameDifference: number;
}
