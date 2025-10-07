
'use client'

import React, { useState, useEffect, useMemo } from 'react';

export const dynamic = 'force-dynamic';
import { usePadelStore } from '../hooks/usePadelStore.tsx';
import { calculateTournamentStandings } from '../services/tournamentService.ts';
import { printTournamentReport } from '../services/printService.ts';
import { Tournament } from '../types.ts';
import Card from '../components/ui/Card.tsx';
import Button from '../components/ui/Button.tsx';
import Modal from '../components/ui/Modal.tsx';
import { TrashIcon, PrintIcon, PencilIcon, ChevronDownIcon } from '../components/ui/Icons.tsx';

type Page = 'Ranking' | 'Players' | 'Matches' | 'Draw' | 'Tournaments';

interface TournamentsPageProps {
    setActivePage: (page: Page) => void;
}

const TournamentsSkeleton = () => (
    <div className="space-y-6 animate-pulse">
        {[...Array(2)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-800 rounded-lg shadow-lg">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                    <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
                </div>
                <div className="p-6">
                     <div className="h-12 bg-gray-50 dark:bg-gray-900 rounded-lg"></div>
                </div>
            </div>
        ))}
    </div>
);


const TournamentsPage: React.FC<TournamentsPageProps> = ({ setActivePage }) => {
    const { tournaments, matches, deleteTournament, getPlayerById, updateTournament, loading } = usePadelStore();
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [tournamentToEdit, setTournamentToEdit] = useState<Tournament | null>(null);
    const [editName, setEditName] = useState('');
    const [editClub, setEditClub] = useState('');
    const [editDate, setEditDate] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [expandedNames, setExpandedNames] = useState<Set<string>>(new Set());

    useEffect(() => {
        if (tournamentToEdit) {
            setEditName(tournamentToEdit.name);
            setEditClub(tournamentToEdit.club);
            setEditDate(new Date(tournamentToEdit.date).toISOString().split('T')[0]);
        }
    }, [tournamentToEdit]);

    const toggleExpand = (name: string) => {
        setExpandedNames(prev => {
            const newSet = new Set(prev);
            if (newSet.has(name)) {
                newSet.delete(name);
            } else {
                newSet.add(name);
            }
            return newSet;
        });
    };

    const handlePrint = (tournament: Tournament) => {
        const tournamentMatches = matches.filter(m => m.tournamentId === tournament.id);
        const standings = calculateTournamentStandings(tournamentMatches, getPlayerById);
        printTournamentReport(tournament, standings, tournamentMatches, getPlayerById);
    };

    const handleDelete = (tournamentId: string) => {
        if (window.confirm('Are you sure you want to delete this tournament day? This will also delete all associated matches.')) {
            deleteTournament(tournamentId);
        }
    };
    
    const handleEdit = (tournament: Tournament) => {
        setTournamentToEdit(tournament);
        setIsEditModalOpen(true);
    };

    const handleEditSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (tournamentToEdit && editClub.trim() && editName.trim()) {
            setIsSubmitting(true);
            try {
                await updateTournament(tournamentToEdit.id, {
                    name: editName,
                    club: editClub,
                    date: new Date(editDate).toISOString(),
                });
                setIsEditModalOpen(false);
                setTournamentToEdit(null);
            } catch (error) {
                console.error("Failed to update tournament:", error);
            } finally {
                setIsSubmitting(false);
            }
        }
    };
    
    const tournamentsByName = useMemo(() => {
        const groups: { [key: string]: Tournament[] } = {};
        tournaments.forEach(t => {
            if (!groups[t.name]) {
                groups[t.name] = [];
            }
            groups[t.name].push(t);
        });
        Object.values(groups).forEach(group => group.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
        return groups;
    }, [tournaments]);

    const sortedTournamentNames = Object.keys(tournamentsByName).sort((a, b) => {
        const dateA = new Date(tournamentsByName[a][0].date).getTime();
        const dateB = new Date(tournamentsByName[b][0].date).getTime();
        return dateB - dateA;
    });

    return (
        <>
            <div className="mb-6">
                 <Card>
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-2">
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                                Ready for a new challenge?
                            </h2>
                            <p className="text-gray-500 dark:text-gray-400 mt-1">
                                Organize a new match day, draw pairs, and record scores.
                            </p>
                        </div>
                        <Button onClick={() => setActivePage('Draw')} size="lg" className="w-full sm:w-auto flex-shrink-0">
                            Start New Match Day
                        </Button>
                    </div>
                </Card>
            </div>

            <div className="space-y-6">
                {loading ? (
                    <TournamentsSkeleton />
                ) : sortedTournamentNames.length > 0 ? (
                    sortedTournamentNames.map(name => {
                        const tournamentDays = tournamentsByName[name];
                        const isExpanded = expandedNames.has(name);
                        return (
                            <Card 
                                key={name} 
                                title={
                                    <div onClick={() => toggleExpand(name)} className="flex items-center cursor-pointer">
                                        <ChevronDownIcon className={`h-5 w-5 mr-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                        <span className="font-bold text-xl">{name}</span>
                                    </div>
                                }
                            >
                                {isExpanded && (
                                    <div className="space-y-3">
                                        {tournamentDays.map(day => (
                                            <div key={day.id} className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg shadow flex justify-between items-center">
                                                <div>
                                                    <h3 className="font-semibold text-lg text-gray-900 dark:text-white">{day.type}</h3>
                                                    <p className="text-sm text-gray-500 dark:text-gray-400">{day.club} - {new Date(day.date).toLocaleDateString()}</p>
                                                </div>
                                                <div className="flex space-x-2">
                                                    <Button size="sm" variant="secondary" onClick={() => handleEdit(day)} className="!p-2" aria-label="Edit Tournament Day"><PencilIcon /></Button>
                                                    <Button size="sm" variant="secondary" onClick={() => handlePrint(day)} aria-label="Print Report"><PrintIcon /></Button>
                                                    <Button size="sm" variant="danger" onClick={() => handleDelete(day.id)} className="!p-2" aria-label="Delete Tournament Day"><TrashIcon /></Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </Card>
                        );
                    })
                ) : (
                    <Card>
                        <p className="text-center py-8 text-gray-500">No tournaments have been played yet. Use the Pair Draw page to start one.</p>
                    </Card>
                )}
            </div>

            <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Edit Tournament Day">
                <form onSubmit={handleEditSubmit} className="space-y-4">
                     <div>
                        <label htmlFor="edit-name" className="block text-sm font-medium text-gray-500 dark:text-gray-400">Tournament Name</label>
                        <input
                            type="text"
                            id="edit-name"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="mt-1 block w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm"
                            required
                            disabled={isSubmitting}
                        />
                    </div>
                     <div>
                        <label htmlFor="edit-club" className="block text-sm font-medium text-gray-500 dark:text-gray-400">Club Name</label>
                        <input
                            type="text"
                            id="edit-club"
                            value={editClub}
                            onChange={(e) => setEditClub(e.target.value)}
                            className="mt-1 block w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm"
                            required
                            disabled={isSubmitting}
                        />
                    </div>
                    <div>
                        <label htmlFor="edit-date" className="block text-sm font-medium text-gray-500 dark:text-gray-400">Date</label>
                        <input
                            type="date"
                            id="edit-date"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                            className="mt-1 block w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-sky-500 focus:border-sky-500 sm:text-sm"
                            required
                            disabled={isSubmitting}
                        />
                    </div>
                    <div className="flex justify-end pt-4">
                        <Button type="button" variant="secondary" onClick={() => setIsEditModalOpen(false)} className="mr-2" disabled={isSubmitting}>Cancel</Button>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </div>
                </form>
            </Modal>
        </>
    );
};

export default TournamentsPage;
