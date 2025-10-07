
'use client'

import React, { useState, useMemo } from 'react';
import { Player, TournamentType, Match, SetScore, Tournament, TournamentStandingEntry } from '../types.ts';
import { usePadelStore } from '../hooks/usePadelStore.tsx';
import { calculateTournamentStandings } from '../services/tournamentService.ts';
import { printTournamentReport, printBlankScoreSheet } from '../services/printService.ts';
import Card from './ui/Card.tsx';
import Button from './ui/Button.tsx';
import MatchScoreInput from './ui/MatchScoreInput.tsx';
import Modal from './ui/Modal.tsx';
import { PrintIcon } from './ui/Icons.tsx';

interface TournamentFlowProps {
    pairs: [Player, Player][];
    onFinish: () => void;
}

type Step = 'setup' | 'scoring' | 'results';

// Generate round-robin matches for 4 pairs
const generateRoundRobinMatches = (pairs: [Player, Player][]): Omit<Match, 'id' | 'date' | 'winner' | 'sets'>[] => {
    if (pairs.length !== 4) return [];
    
    const schedule = [
        [0, 1, 2, 3], // Round 1: P0 vs P1, P2 vs P3
        [0, 2, 1, 3], // Round 2: P0 vs P2, P1 vs P3
        [0, 3, 1, 2], // Round 3: P0 vs P3, P1 vs P2
    ];

    const matches: Omit<Match, 'id' | 'date' | 'winner' | 'sets'>[] = [];
    
    schedule.forEach(round => {
        matches.push({
            team1: [pairs[round[0]][0].id, pairs[round[0]][1].id],
            team2: [pairs[round[1]][0].id, pairs[round[1]][1].id],
        });
        matches.push({
            team1: [pairs[round[2]][0].id, pairs[round[2]][1].id],
            team2: [pairs[round[3]][0].id, pairs[round[3]][1].id],
        });
    });

    return matches;
};


const TournamentFlow: React.FC<TournamentFlowProps> = ({ pairs, onFinish }) => {
    const { tournaments, addMultipleMatches, getPlayerById } = usePadelStore();
    const [step, setStep] = useState<Step>('setup');
    const [tournamentDate, setTournamentDate] = useState(new Date().toISOString().split('T')[0]);
    const [clubName, setClubName] = useState('');
    const [tournamentName, setTournamentName] = useState('');
    const [selectedTournamentName, setSelectedTournamentName] = useState('');
    const [isCreatingNew, setIsCreatingNew] = useState(true);
    const [matchScores, setMatchScores] = useState<Record<number, SetScore[]>>({});
    const [finalStandings, setFinalStandings] = useState<TournamentStandingEntry[]>([]);
    const [createdTournament, setCreatedTournament] = useState<Tournament | null>(null);
    const [completedMatches, setCompletedMatches] = useState<Match[]>([]);
    const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const existingTournamentNames = useMemo(() => Array.from(new Set(tournaments.map(t => t.name))), [tournaments]);

    const tournamentMatches = useMemo(() => generateRoundRobinMatches(pairs), [pairs]);

    const handleSetsChange = (matchIndex: number, sets: SetScore[]) => {
        setMatchScores(prev => ({ ...prev, [matchIndex]: sets }));
    };

    const handleStartScoring = () => {
        const finalName = isCreatingNew ? tournamentName : selectedTournamentName;
        if (finalName.trim() === '' || clubName.trim() === '') {
            alert('Please provide a tournament name and a club name.');
            return;
        }
        setStep('scoring');
    };
    
    const handleFinishScoring = async () => {
        if (Object.keys(matchScores).length !== tournamentMatches.length) {
            alert('Please enter scores for all matches.');
            return;
        }

        setIsSubmitting(true);
        try {
            const finalName = isCreatingNew ? tournamentName : selectedTournamentName;

            const newTournamentData: Omit<Tournament, 'id'> = {
                name: finalName,
                type: TournamentType.TorneOtto,
                date: new Date(tournamentDate).toISOString(),
                club: clubName,
                matchIds: []
            };
            
            const finalMatches: Omit<Match, 'id'>[] = tournamentMatches.map((match, index) => {
                const sets = matchScores[index] || [{ team1: 0, team2: 0 }];
                const team1Games = sets.reduce((sum, set) => sum + set.team1, 0);
                const team2Games = sets.reduce((sum, set) => sum + set.team2, 0);
                return {
                    ...match,
                    date: new Date(tournamentDate).toISOString(),
                    sets,
                    winner: team1Games > team2Games ? 'team1' : 'team2',
                };
            });

            // This single call to the store now handles creating the tournament, matches, and recalculating all ELOs on the backend.
            await addMultipleMatches(finalMatches, newTournamentData);
            
            // For display purposes, we can calculate standings on the client with the data we have.
            // In a real-world scenario, you might get the final standings back from the API response.
            const tempCompletedMatches = finalMatches.map((m, i) => ({
                ...m,
                id: `temp_${i}`,
            })) as Match[];
             const tempCreatedTournament = {
                ...newTournamentData,
                id: `temp_tournament`
             } as Tournament;


            const standings = calculateTournamentStandings(tempCompletedMatches, getPlayerById);
            setFinalStandings(standings);
            setCompletedMatches(tempCompletedMatches);
            setCreatedTournament(tempCreatedTournament);

            setStep('results');
        } catch (error) {
            console.error("Failed to save tournament matches", error);
            alert("There was an error saving the tournament. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleFinishAndClose = () => {
        setIsSuccessModalOpen(true);
    };

    const handlePrintBlank = () => {
        const finalName = isCreatingNew ? tournamentName : selectedTournamentName;
        const tournamentDetails = {
            name: finalName,
            club: clubName,
            date: tournamentDate,
            type: TournamentType.TorneOtto,
        };
        printBlankScoreSheet(tournamentDetails, pairs, tournamentMatches, getPlayerById);
    };

    const handleSelectExistingTournament = (name: string) => {
        setSelectedTournamentName(name);
        if (name) {
            const existingTournament = tournaments.find(t => t.name === name);
            if (existingTournament) {
                setClubName(existingTournament.club);
            }
        } else {
            setClubName('');
        }
    };

    const getTeamPlayers = (teamIds: [string, string]): [Player, Player] | null => {
        const p1 = getPlayerById(teamIds[0]);
        const p2 = getPlayerById(teamIds[1]);
        if (p1 && p2) return [p1, p2];
        return null;
    };
    
    if (step === 'setup') {
        return (
            <Card title="Tournament Setup: TorneOtto 30'">
                <div className="space-y-4">
                     <div>
                        <label className="block text-sm font-medium text-gray-500 dark:text-gray-400">Tournament</label>
                        <div className="mt-1 flex rounded-md shadow-sm">
                            <button onClick={() => { setIsCreatingNew(true); setClubName(''); setSelectedTournamentName(''); }} className={`px-4 py-2 rounded-l-md text-sm font-medium focus:outline-none ${isCreatingNew ? 'bg-sky-600 text-white' : 'bg-gray-200 dark:bg-gray-600'}`}>New</button>
                            <button onClick={() => setIsCreatingNew(false)} disabled={existingTournamentNames.length === 0} className={`px-4 py-2 rounded-r-md text-sm font-medium focus:outline-none ${!isCreatingNew ? 'bg-sky-600 text-white' : 'bg-gray-200 dark:bg-gray-600'} disabled:opacity-50`}>Existing</button>
                        </div>
                    </div>

                    {isCreatingNew ? (
                        <div>
                            <label htmlFor="tournamentName" className="block text-sm font-medium text-gray-500 dark:text-gray-400">New Tournament Name</label>
                            <input
                                type="text"
                                id="tournamentName"
                                value={tournamentName}
                                onChange={e => setTournamentName(e.target.value)}
                                placeholder="e.g., Summer League 2024"
                                className="mt-1 block w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm"
                            />
                        </div>
                    ) : (
                        <div>
                            <label htmlFor="selectTournament" className="block text-sm font-medium text-gray-500 dark:text-gray-400">Select Existing Tournament</label>
                             <select
                                id="selectTournament"
                                value={selectedTournamentName}
                                onChange={e => handleSelectExistingTournament(e.target.value)}
                                className="mt-1 block w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm"
                            >
                                <option value="">Select a tournament</option>
                                {existingTournamentNames.map(name => <option key={name} value={name}>{name}</option>)}
                            </select>
                        </div>
                    )}
                    <div>
                        <label htmlFor="tournamentDate" className="block text-sm font-medium text-gray-500 dark:text-gray-400">Date for this Match Day</label>
                        <input
                            type="date"
                            id="tournamentDate"
                            value={tournamentDate}
                            onChange={e => setTournamentDate(e.target.value)}
                            className="mt-1 block w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm"
                        />
                    </div>
                    <div>
                        <label htmlFor="clubName" className="block text-sm font-medium text-gray-500 dark:text-gray-400">Club Name</label>
                        <input
                            type="text"
                            id="clubName"
                            value={clubName}
                            onChange={e => setClubName(e.target.value)}
                            placeholder="e.g., Padel Club Milano"
                            className="mt-1 block w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm disabled:bg-gray-200 dark:disabled:bg-gray-600"
                            disabled={!isCreatingNew}
                        />
                    </div>
                    <Button onClick={handleStartScoring} className="w-full">Start Scoring</Button>
                </div>
            </Card>
        );
    }
    
    if (step === 'scoring') {
        return (
            <Card title={
                 <div className="flex justify-between items-center">
                    <span>Enter Match Scores</span>
                    <Button onClick={handlePrintBlank} variant="ghost" size="sm">
                        <PrintIcon /> Print Blank Score Sheet
                    </Button>
                </div>
            }>
                <div className="space-y-6">
                    {tournamentMatches.map((match, index) => {
                        const team1 = getTeamPlayers(match.team1);
                        const team2 = getTeamPlayers(match.team2);
                        if (!team1 || !team2) return null;

                        return (
                            <div key={index} className="grid grid-cols-3 items-center gap-2 bg-gray-50 dark:bg-gray-900 p-3 rounded-lg">
                                <div className="text-right">
                                    <p className="font-semibold">{team1[0].name} & {team1[1].name}</p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">ELO: {((team1[0].currentElo + team1[1].currentElo)/2).toFixed(2)}</p>
                                </div>
                                <MatchScoreInput
                                    sets={matchScores[index] || [{team1: 0, team2: 0}]}
                                    onSetsChange={(sets) => handleSetsChange(index, sets)}
                                />
                                <div>
                                     <p className="font-semibold">{team2[0].name} & {team2[1].name}</p>
                                     <p className="text-xs text-gray-500 dark:text-gray-400">ELO: {((team2[0].currentElo + team2[1].currentElo)/2).toFixed(2)}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
                 <Button onClick={handleFinishScoring} className="w-full mt-6" disabled={isSubmitting}>
                    {isSubmitting ? 'Calculating...' : 'Calculate Results'}
                </Button>
            </Card>
        )
    }

    if (step === 'results') {
        return (
             <>
                <Card title="Tournament Results">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                            <thead className="text-xs text-gray-700 dark:text-gray-300 uppercase bg-gray-50 dark:bg-gray-700">
                                <tr>
                                    <th scope="col" className="px-4 py-3">Pos</th>
                                    <th scope="col" className="px-4 py-3">Team</th>
                                    <th scope="col" className="px-4 py-3">Pts</th>
                                    <th scope="col" className="px-4 py-3">Games Won</th>
                                    <th scope="col" className="px-4 py-3">Games Lost</th>
                                    <th scope="col" className="px-4 py-3">Diff</th>
                                </tr>
                            </thead>
                            <tbody>
                                {finalStandings.map((entry, index) => (
                                    <tr key={entry.teamId} className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                        <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{index + 1}</td>
                                        <td className="px-4 py-3">{entry.team[0].name} & {entry.team[1].name}</td>
                                        <td className="px-4 py-3">{entry.points}</td>
                                        <td className="px-4 py-3">{entry.gamesWon}</td>
                                        <td className="px-4 py-3">{entry.gamesLost}</td>
                                        <td className={`px-4 py-3 font-bold ${entry.gameDifference >= 0 ? 'text-green-500 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>{entry.gameDifference}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="flex justify-between mt-6">
                        <Button onClick={() => createdTournament && printTournamentReport(createdTournament, finalStandings, completedMatches, getPlayerById)} variant="secondary">Print Report</Button>
                        <Button onClick={handleFinishAndClose}>Finish & Close</Button>
                    </div>
                </Card>
                <Modal isOpen={isSuccessModalOpen} onClose={onFinish} title="Success!">
                    <div className="space-y-2">
                        <p>The tournament day and all its match results have been saved successfully.</p>
                        <p>All affected player ELO ratings have been recalculated by the server.</p>
                    </div>
                    <div className="flex justify-end pt-4 mt-4">
                        <Button onClick={onFinish}>Close</Button>
                    </div>
                </Modal>
             </>
        )
    }

    return null;
};

export default TournamentFlow;
