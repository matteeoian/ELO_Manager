
'use client'

import React, { useMemo, useState } from 'react';

export const dynamic = 'force-dynamic';
import { usePadelStore } from '../hooks/usePadelStore.tsx';
import { RankingEntry } from '../types.ts';
import Card from '../components/ui/Card.tsx';
import Button from '../components/ui/Button.tsx';
import RankingChart from '../components/RankingChart.tsx';
import { PrintIcon, ArrowUpIcon, ArrowDownIcon, ArrowStableIcon, ChevronDownIcon } from '../components/ui/Icons.tsx';
import { printRanking } from '../services/printService.ts';

interface RankingPageProps {
    theme: 'light' | 'dark';
}

const RankingSkeleton: React.FC = () => (
    <div className="space-y-2 animate-pulse">
        {[...Array(8)].map((_, i) => (
            <div key={i} className="flex items-center space-x-4 p-4">
                <div className="h-6 w-6 bg-gray-200 dark:bg-gray-700 rounded-md"></div>
                <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                </div>
                <div className="h-6 w-16 bg-gray-200 dark:bg-gray-700 rounded-md"></div>
                <div className="h-6 w-8 bg-gray-200 dark:bg-gray-700 rounded-md"></div>
            </div>
        ))}
    </div>
);


const RankingPage: React.FC<RankingPageProps> = ({ theme }) => {
    const { players, matches, eloHistory, tournaments, loading } = usePadelStore();
    const [expandedPlayerId, setExpandedPlayerId] = useState<string | null>(null);

    const rankingData: RankingEntry[] = useMemo(() => {
        if (loading && !players.length) {
            return [];
        }

        const sortedEventsByDate = [...eloHistory].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        
        return players
            .map(player => {
                const playerMatches = matches.filter(m => m.team1.includes(player.id) || m.team2.includes(player.id));
                const matchesPlayed = playerMatches.length;

                let matchesWon = 0;
                let gamesWon = 0;
                let gamesLost = 0;

                playerMatches.forEach(match => {
                    const isTeam1 = match.team1.includes(player.id);
                    const team1GamesTotal = match.sets.reduce((sum, set) => sum + set.team1, 0);
                    const team2GamesTotal = match.sets.reduce((sum, set) => sum + set.team2, 0);

                    if (isTeam1) {
                        gamesWon += team1GamesTotal;
                        gamesLost += team2GamesTotal;
                        if (match.winner === 'team1') {
                            matchesWon++;
                        }
                    } else {
                        gamesWon += team2GamesTotal;
                        gamesLost += team1GamesTotal;
                        if (match.winner === 'team2') {
                            matchesWon++;
                        }
                    }
                });
                
                const winPercentage = matchesPlayed > 0 ? (matchesWon / matchesPlayed) * 100 : 0;
                const lastEloEntry = sortedEventsByDate.find(e => e.playerId === player.id);

                return {
                    ...player,
                    rank: 0, // will be assigned after sorting
                    matchesPlayed,
                    matchesWon,
                    gamesWon,
                    gamesLost,
                    winPercentage,
                    lastDelta: lastEloEntry ? lastEloEntry.delta : null,
                };
            })
            .sort((a, b) => b.currentElo - a.currentElo)
            .map((player, index) => ({ ...player, rank: index + 1 }));
    }, [players, matches, eloHistory, loading]);

    const handleToggleExpand = (playerId: string) => {
        setExpandedPlayerId(prevId => (prevId === playerId ? null : playerId));
    };

    return (
        <div className="space-y-6">
            <Card>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Player Ranking</h2>
                    <Button onClick={() => printRanking(rankingData, eloHistory, matches, tournaments)} size="md" disabled={loading || rankingData.length === 0}>
                        <PrintIcon /> Print
                    </Button>
                </div>
                <div className="overflow-x-auto">
                    {loading && !players.length ? <RankingSkeleton /> : (
                        <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                            <thead className="text-xs text-gray-700 dark:text-gray-300 uppercase bg-gray-50 dark:bg-gray-700/50">
                                <tr>
                                    <th scope="col" className="px-4 py-3">Rank</th>
                                    <th scope="col" className="px-4 py-3">Player</th>
                                    <th scope="col" className="px-4 py-3">ELO</th>
                                    <th scope="col" className="px-4 py-3 text-center">Last Δ</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rankingData.map(player => {
                                    const isExpanded = expandedPlayerId === player.id;
                                    const playerHistory = eloHistory
                                        .filter(entry => entry.playerId === player.id)
                                        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

                                    return (
                                        <React.Fragment key={player.id}>
                                            <tr
                                                className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
                                                onClick={() => handleToggleExpand(player.id)}
                                            >
                                                <td className="px-4 py-4 font-medium text-gray-900 dark:text-white">{player.rank}</td>
                                                <td className="px-4 py-4 font-semibold text-gray-900 dark:text-white">
                                                    <div className="flex items-center">
                                                        <span>{player.name} {player.surname}</span>
                                                        {playerHistory.length > 0 && (
                                                            <ChevronDownIcon className={`ml-2 h-4 w-4 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4 font-bold text-sky-600 dark:text-sky-400">{player.currentElo.toFixed(2)}</td>
                                                <td className="px-4 py-4">
                                                <div className="flex justify-center" title={player.lastDelta !== null ? `${player.lastDelta >= 0 ? '+' : ''}${player.lastDelta.toFixed(2)}` : 'No change'}>
                                                        {player.lastDelta !== null && player.lastDelta > 0 && <ArrowUpIcon className="h-5 w-5 text-green-500" />}
                                                        {player.lastDelta !== null && player.lastDelta < 0 && <ArrowDownIcon className="h-5 w-5 text-red-500" />}
                                                        {(player.lastDelta === null || player.lastDelta === 0) && <ArrowStableIcon className="h-5 w-5 text-gray-500" />}
                                                    </div>
                                                </td>
                                            </tr>
                                            {isExpanded && playerHistory.length > 0 && (
                                                <tr className="bg-gray-50 dark:bg-gray-900/50">
                                                    <td colSpan={4} className="p-0">
                                                        <div className="p-4">
                                                            <h4 className="text-sm font-semibold mb-2 text-gray-800 dark:text-gray-200">ELO History</h4>
                                                            <ul className="list-none p-0 m-0 space-y-2">
                                                                {playerHistory.map(entry => {
                                                                    let description = '';
                                                                    if (entry.type === 'manual') {
                                                                        description = 'Manual Update';
                                                                    } else if (entry.type === 'tournament') {
                                                                        const tournament = tournaments.find(t => t.id === entry.eventId);
                                                                        description = tournament ? `${tournament.type} (${tournament.name})` : 'Tournament Day';
                                                                    } else {
                                                                        description = 'Friendly Match';
                                                                    }
                                                                    const deltaSign = entry.delta >= 0 ? '+' : '';
                                                                    return (
                                                                        <li key={entry.eventId + entry.type} className="flex justify-between items-center text-xs p-2 rounded-md bg-white dark:bg-gray-800 shadow-sm">
                                                                            <div className="text-gray-500 dark:text-gray-400">
                                                                                <span className="font-medium text-gray-700 dark:text-gray-300">{description}</span> on {new Date(entry.date).toLocaleDateString()}
                                                                            </div>
                                                                            <strong className={`font-mono ${entry.delta >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                                                                                {deltaSign}{entry.delta.toFixed(2)}
                                                                            </strong>
                                                                        </li>
                                                                    );
                                                                })}
                                                            </ul>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                 {(rankingData.length === 0 && !loading) && (
                    <p className="text-center py-8 text-gray-500">No players found. Add players on the Players page to get started.</p>
                )}
                </div>
            </Card>
            
            <RankingChart theme={theme} />
        </div>
    );
};

export default RankingPage;
