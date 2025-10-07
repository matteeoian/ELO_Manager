
'use client'

import React, { useState, useMemo, useEffect } from 'react';

export const dynamic = 'force-dynamic';
import { usePadelStore } from '../hooks/usePadelStore.tsx';
import { Player, SetScore, Tournament, Match, TournamentType } from '../types.ts';
import Card from '../components/ui/Card.tsx';
import Button from '../components/ui/Button.tsx';
import Modal from '../components/ui/Modal.tsx';
import MatchScoreInput from '../components/ui/MatchScoreInput.tsx';
import { TrashIcon, ChevronDownIcon, PencilIcon } from '../components/ui/Icons.tsx';

const PlayerSelect: React.FC<{
    players: Player[];
    selectedPlayers: string[];
    value: string;
    onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
    disabled?: boolean;
}> = ({ players, selectedPlayers, value, onChange, disabled }) => (
    <select
        value={value}
        onChange={onChange}
        className="block w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm"
        disabled={disabled}
    >
        <option value="">Select Player</option>
        {players.map(p => (
            <option key={p.id} value={p.id} disabled={selectedPlayers.includes(p.id) && p.id !== value}>
                {p.name} {p.surname}
            </option>
        ))}
    </select>
);

const HistorySkeleton: React.FC = () => (
    <div className="space-y-4 animate-pulse">
        <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
        <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
        <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
    </div>
);

const MatchesPage: React.FC = () => {
    const { players, matches, tournaments, eloHistory, addMatch, deleteMatch, getPlayerById, deleteTournament, updateTournamentMatches, loading } = usePadelStore();
    const [team1Player1, setTeam1Player1] = useState('');
    const [team1Player2, setTeam1Player2] = useState('');
    const [team2Player1, setTeam2Player1] = useState('');
    const [team2Player2, setTeam2Player2] = useState('');
    const [sets, setSets] = useState<SetScore[]>([{ team1: 0, team2: 0 }]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
    const [editingTournament, setEditingTournament] = useState<Tournament | null>(null);
    const [editScores, setEditScores] = useState<Record<string, SetScore[]>>({});

    useEffect(() => {
        if (editingTournament) {
            const tournamentMatches = matches.filter(m => m.tournamentId === editingTournament.id);
            const initialScores = tournamentMatches.reduce((acc, match) => {
                acc[match.id] = match.sets;
                return acc;
            }, {} as Record<string, SetScore[]>);
            setEditScores(initialScores);
        }
    }, [editingTournament, matches]);

    const selectedPlayers = [team1Player1, team1Player2, team2Player1, team2Player2].filter(Boolean);
    const sortedPlayers = [...players].sort((a,b) => a.name.localeCompare(b.name));

    const resetForm = () => {
        setTeam1Player1('');
        setTeam1Player2('');
        setTeam2Player1('');
        setTeam2Player2('');
        setSets([{ team1: 0, team2: 0 }]);
    };
    
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (selectedPlayers.length !== 4) {
            alert('Please select four unique players.');
            return;
        }

        const team1Games = sets.reduce((sum, set) => sum + set.team1, 0);
        const team2Games = sets.reduce((sum, set) => sum + set.team2, 0);

        if (team1Games === team2Games) {
            alert('The match cannot be a draw. Please declare a winner.');
            return;
        }

        setIsSubmitting(true);
        try {
            await addMatch({
                date: new Date().toISOString(),
                team1: [team1Player1, team1Player2],
                team2: [team2Player1, team2Player2],
                sets,
                winner: team1Games > team2Games ? 'team1' : 'team2',
            });
            resetForm();
        } catch (error) {
            console.error("Failed to add match:", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleEditScoresSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingTournament) return;

        const matchUpdates = Object.keys(editScores).map((matchId) => ({
            matchId,
            sets: editScores[matchId],
        }));

        for (const update of matchUpdates) {
            const team1Games = update.sets.reduce((sum, set) => sum + set.team1, 0);
            const team2Games = update.sets.reduce((sum, set) => sum + set.team2, 0);
            if (team1Games === team2Games) {
                alert("Matches in a tournament cannot be a draw. Please declare a winner for all matches.");
                return;
            }
        }
        
        setIsSubmitting(true);
        try {
            await updateTournamentMatches(matchUpdates);
            setEditingTournament(null);
        } catch (error) {
            console.error("Failed to update scores:", error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const toggleExpand = (id: string) => {
        setExpandedItems(prev => {
            const newSet = new Set(prev);
            if (newSet.has(id)) {
                newSet.delete(id);
            } else {
                newSet.add(id);
            }
            return newSet;
        });
    };

    const { individualMatches, tournamentsByName, sortedTournamentNames } = useMemo(() => {
        const individualMatches = matches
            .filter(m => !m.tournamentId)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        const tournamentsByName: { [key: string]: Tournament[] } = {};
        tournaments.forEach(t => {
            if (!tournamentsByName[t.name]) {
                tournamentsByName[t.name] = [];
            }
            tournamentsByName[t.name].push(t);
        });

        Object.values(tournamentsByName).forEach(group => group.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        
        const sortedTournamentNames = Object.keys(tournamentsByName).sort((a, b) => {
            const dateA = new Date(tournamentsByName[a][0].date).getTime();
            const dateB = new Date(tournamentsByName[b][0].date).getTime();
            return dateB - dateA;
        });

        return { individualMatches, tournamentsByName, sortedTournamentNames };
    }, [matches, tournaments]);


    return (
        <div className="space-y-6">
            <Card title="Add New Match">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                            <h4 className="font-semibold text-lg text-gray-900 dark:text-white">Team 1</h4>
                            <PlayerSelect players={sortedPlayers} selectedPlayers={selectedPlayers} value={team1Player1} onChange={e => setTeam1Player1(e.target.value)} disabled={isSubmitting} />
                            <PlayerSelect players={sortedPlayers} selectedPlayers={selectedPlayers} value={team1Player2} onChange={e => setTeam1Player2(e.target.value)} disabled={isSubmitting} />
                        </div>
                        <div className="space-y-2 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                            <h4 className="font-semibold text-lg text-gray-900 dark:text-white">Team 2</h4>
                            <PlayerSelect players={sortedPlayers} selectedPlayers={selectedPlayers} value={team2Player1} onChange={e => setTeam2Player1(e.target.value)} disabled={isSubmitting} />
                            <PlayerSelect players={sortedPlayers} selectedPlayers={selectedPlayers} value={team2Player2} onChange={e => setTeam2Player2(e.target.value)} disabled={isSubmitting} />
                        </div>
                    </div>
                    <div className="text-center">
                        <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Score</label>
                        <MatchScoreInput sets={sets} onSetsChange={setSets} disabled={isSubmitting} />
                    </div>
                    <Button type="submit" className="w-full" disabled={isSubmitting || selectedPlayers.length < 4}>
                        {isSubmitting ? 'Adding Match...' : 'Add Match'}
                    </Button>
                </form>
            </Card>

            <Card title="Match History">
                {loading ? <HistorySkeleton /> : (
                    <div className="space-y-4">
                        {sortedTournamentNames.map(name => {
                            const tournamentDays = tournamentsByName[name];
                            const isExpanded = expandedItems.has(`name_${name}`);
                            return (
                                <div key={name} className="bg-gray-100 dark:bg-gray-800 rounded-lg shadow overflow-hidden">
                                    <div className="p-4 flex justify-between items-center cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700" onClick={() => toggleExpand(`name_${name}`)}>
                                        <div className="flex items-center">
                                            <ChevronDownIcon className={`h-5 w-5 mr-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                            <h3 className="font-bold text-lg text-gray-900 dark:text-white">{name}</h3>
                                        </div>
                                    </div>
                                    {isExpanded && (
                                        <div className="px-4 pb-4 space-y-3">
                                            {tournamentDays.map(day => {
                                                const isDayExpanded = expandedItems.has(`day_${day.id}`);
                                                return (
                                                    <div key={day.id} className="bg-gray-50 dark:bg-gray-800/50 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                                                        <div className="p-3 flex justify-between items-center cursor-pointer hover:bg-gray-200/50 dark:hover:bg-gray-700/50" onClick={() => toggleExpand(`day_${day.id}`)}>
                                                            <div className="flex items-center">
                                                                <ChevronDownIcon className={`h-5 w-5 mr-2 transition-transform ${isDayExpanded ? 'rotate-180' : ''}`} />
                                                                <div>
                                                                    <p className="font-semibold text-gray-900 dark:text-white">{day.type} @ {day.club}</p>
                                                                    <p className="text-sm text-gray-500 dark:text-gray-400">{new Date(day.date).toLocaleDateString()}</p>
                                                                </div>
                                                            </div>
                                                            <div className="flex items-center space-x-2" onClick={e => e.stopPropagation()}>
                                                                <Button variant="secondary" size="sm" onClick={() => setEditingTournament(day)} className="!p-2"><PencilIcon /></Button>
                                                                <Button variant="danger" size="sm" onClick={async () => await deleteTournament(day.id)} className="!p-2"><TrashIcon /></Button>
                                                            </div>
                                                        </div>
                                                        {isDayExpanded && (
                                                            <div className="p-3 border-t border-gray-200 dark:border-gray-700 space-y-3">
                                                                {matches.filter(m => m.tournamentId === day.id).map((match, index) => {
                                                                    const team1 = match.team1.map(p => getPlayerById(p)!);
                                                                    const team2 = match.team2.map(p => getPlayerById(p)!);
                                                                    const court = day.type === TournamentType.TorneOtto ? `Court ${(index % 2) + 1}` : null;
                                                                    return (
                                                                        <div key={match.id} className="flex items-center justify-between text-sm">
                                                                            {court && <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 w-16">{court}</span>}
                                                                            <div className={`text-right flex-1 ${match.winner === 'team1' ? 'font-bold' : ''}`}>{team1[0]?.name} & {team1[1]?.name}</div>
                                                                            <span className="mx-4 font-bold text-sky-500">{match.sets.map(s => `${s.team1}-${s.team2}`).join(' ')}</span>
                                                                            <div className={`text-left flex-1 ${match.winner === 'team2' ? 'font-bold' : ''}`}>{team2[0]?.name} & {team2[1]?.name}</div>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        })}

                        {individualMatches.map(match => {
                            const team1 = match.team1.map(p => getPlayerById(p)!);
                            const team2 = match.team2.map(p => getPlayerById(p)!);
                            const getPlayerDelta = (playerId: string) => eloHistory.find(e => e.type === 'match' && e.eventId === match.id && e.playerId === playerId);

                            // Fallback for when player data is not available yet
                            if (!team1[0] || !team1[1] || !team2[0] || !team2[1]) {
                                return null;
                            }

                            const deltas = [...team1, ...team2].map(p => getPlayerDelta(p.id)?.delta);
                            const eloChange = deltas.find(d => d !== undefined && d > 0) || 0;

                            return (
                                <div key={match.id} className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg shadow">
                                    <div className="flex justify-between items-center mb-2">
                                        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Friendly Match</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">{new Date(match.date).toLocaleString()}</p>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div className={`text-right flex-1 ${match.winner === 'team1' ? 'font-bold' : ''}`}>{team1[0].name} & {team1[1].name}</div>
                                        <span className="mx-4 font-bold text-xl text-sky-500">{match.sets.map(s => `${s.team1}-${s.team2}`).join(' ')}</span>
                                        <div className={`text-left flex-1 ${match.winner === 'team2' ? 'font-bold' : ''}`}>{team2[0].name} & {team2[1].name}</div>
                                        <Button variant="danger" size="sm" onClick={async () => await deleteMatch(match.id)} className="!p-2 ml-4"><TrashIcon /></Button>
                                    </div>
                                    <div className="text-center text-xs text-gray-500 dark:text-gray-400 mt-2">
                                        ELO Change: <span className={`font-semibold ${eloChange > 0 ? 'text-green-500' : 'text-red-500'}`}>
                                            {eloChange !== 0 ? `±${eloChange.toFixed(2)}` : 'N/A'}
                                        </span>
                                        <span className="italic ml-2">(Note: ELO change shown for historical matches only)</span>
                                    </div>
                                </div>
                            );
                        })}

                        {!loading && matches.length === 0 && (
                            <p className="text-center py-8 text-gray-500">No matches have been recorded yet.</p>
                        )}
                    </div>
                )}
            </Card>

            <Modal isOpen={!!editingTournament} onClose={() => setEditingTournament(null)} title="Edit Match Scores">
                <form onSubmit={handleEditScoresSubmit}>
                    <div className="space-y-4 max-h-[60vh] overflow-y-auto p-1">
                        {editingTournament && matches.filter(m => m.tournamentId === editingTournament.id).map(match => {
                            const team1 = match.team1.map(p => getPlayerById(p)!);
                            const team2 = match.team2.map(p => getPlayerById(p)!);
                            if (!team1[0] || !team2[0]) return null;

                            return (
                               <div key={match.id} className="grid grid-cols-3 items-center gap-2 bg-gray-50 dark:bg-gray-900 p-3 rounded-lg">
                                    <div className="text-right text-sm">
                                        <p className="font-semibold">{team1[0].name} & {team1[1].name}</p>
                                    </div>
                                    <MatchScoreInput
                                        sets={editScores[match.id] || []}
                                        onSetsChange={(sets) => setEditScores(prev => ({ ...prev, [match.id]: sets }))}
                                        disabled={isSubmitting}
                                    />
                                    <div className="text-sm">
                                         <p className="font-semibold">{team2[0].name} & {team2[1].name}</p>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                    <div className="flex justify-end pt-4 mt-4 border-t border-gray-200 dark:border-gray-700">
                        <Button type="button" variant="secondary" onClick={() => setEditingTournament(null)} className="mr-2" disabled={isSubmitting}>Cancel</Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default MatchesPage;
