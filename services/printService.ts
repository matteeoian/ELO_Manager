import { RankingEntry, Tournament, TournamentStandingEntry, Match, Player, TournamentType, EloHistoryEntry } from '../types.ts';

const getPrintStyles = (fontImport: boolean = true) => `
    ${fontImport ? '<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;700&display=swap" rel="stylesheet">' : ''}
    <style>
        @media screen {
            body { 
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; 
                line-height: 1.4; 
                color: #111; 
                font-size: 10px;
            }
        }
        @media print {
            body { 
                -webkit-print-color-adjust: exact; 
                print-color-adjust: exact; 
                font-family: 'Manrope', sans-serif;
            }
            .no-print { display: none !important; }
        }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; margin-bottom: 12px; font-size: 9px; }
        th, td { border: 1px solid #ddd; padding: 5px; text-align: left; vertical-align: top; }
        th { background-color: #f2f2f2; }
        h1, h2, h3 { color: #333; margin: 0; padding: 0; font-family: 'Manrope', sans-serif; }
        h1 { font-size: 18px; margin-bottom: 8px; }
        h2 { font-size: 16px; margin-bottom: 8px; }
        h3 { font-size: 14px; margin-top: 12px; margin-bottom: 4px; border-bottom: 1px solid #eee; padding-bottom: 2px; }
        .delta-positive { color: green !important; }
        .delta-negative { color: red !important; }
        .player-name-cell { vertical-align: middle; }
        .score-box {
            display: inline-block;
            width: 30px;
            height: 20px;
            border: 1px solid #333;
            margin: 0 5px;
        }
    </style>
`;

const openPrintWindow = (title: string, content: string, pageStyles = "") => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>${title}</title>
                <style>@page { size: A4; margin: 20mm; } ${pageStyles}</style>
                ${getPrintStyles()}
            </head>
            <body>
                ${content}
                <script>
                    setTimeout(() => {
                        window.print();
                        window.close();
                    }, 250);
                </script>
            </body>
            </html>
        `);
        printWindow.document.close();
    }
};

export const printChart = (chartContainerId: string) => {
    const chartContainer = document.getElementById(chartContainerId);
    if (!chartContainer) {
        console.error('Chart container not found');
        return;
    }
    const chartHtml = chartContainer.innerHTML;
    
    const pageStyles = `
        @page { size: A4 landscape; margin: 15mm; }
        body { font-size: 8px; }
        h1 { font-size: 16px; margin-bottom: 10px; }
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>ELO History Chart</title>
                ${getPrintStyles(true)}
                <style>${pageStyles}</style>
            </head>
            <body>
                <h1>ELO History Chart</h1>
                <div id="${chartContainerId}">
                    ${chartHtml}
                </div>
                <script>
                    setTimeout(() => {
                        window.print();
                        window.close();
                    }, 500);
                </script>
            </body>
            </html>
        `);
        printWindow.document.close();
    }
};


const getDeltaArrow = (delta: number | null) => {
    if (delta === null || delta === 0) return '<span>-</span>';
    if (delta > 0) return `<span class="delta-positive">▲</span>`;
    return `<span class="delta-negative">▼</span>`;
};

export const printRanking = (
    rankingData: RankingEntry[],
    eloHistory: EloHistoryEntry[],
    matches: Match[],
    tournaments: Tournament[]
) => {
    const tableRows = rankingData.map(player => {
        const playerHistory = eloHistory
            .filter(entry => entry.playerId === player.id)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        const historyList = playerHistory.length > 0 ? `
            <div style="margin-top: 5px; padding-top: 5px; border-top: 1px solid #f0f0f0;">
                ${playerHistory.map(entry => {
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
                    return `<div style="font-size: 8px; padding: 2px 0; display: flex; justify-content: space-between;">
                                <span>
                                    <span style="color: #777;">${description} on ${new Date(entry.date).toLocaleDateString()}:</span>
                                </span>
                                <strong style="white-space: nowrap; padding-left: 10px;" class="${entry.delta >= 0 ? 'delta-positive' : 'delta-negative'}">
                                    ${deltaSign}${entry.delta.toFixed(2)}
                                </strong>
                            </div>`;
                }).join('')}
            </div>
        ` : '';
        
        return `
            <tr style="background-color: #fff;">
                <td style="text-align: center;">${player.rank}</td>
                <td>
                    <div style="font-weight: bold; font-size: 11px;">${player.name} ${player.surname}</div>
                    ${historyList}
                </td>
                <td class="player-name-cell">${player.currentElo.toFixed(2)}</td>
                <td class="player-name-cell" style="text-align: center;">${getDeltaArrow(player.lastDelta)}</td>
                <td class="player-name-cell" style="text-align: center;">${player.matchesPlayed}</td>
                <td class="player-name-cell" style="text-align: center;">${player.matchesWon}</td>
                <td class="player-name-cell" style="text-align: center;">${player.gamesWon} - ${player.gamesLost}</td>
                <td class="player-name-cell" style="text-align: center;">${player.winPercentage.toFixed(1)}%</td>
            </tr>
        `;
    }).join('');

    const content = `
        <div style="display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #333; padding-bottom: 4px; margin-bottom: 8px;">
            <h1 style="margin: 0; font-size: 22px;">Player Ranking</h1>
            <p style="margin: 0; font-size: 9px; color: #555;">Generated on: ${new Date().toLocaleString()}</p>
        </div>
        <table>
            <thead>
                <tr>
                    <th style="text-align: center;">Rank</th>
                    <th>Player & ELO History</th>
                    <th>ELO</th>
                    <th style="text-align: center;">Last Δ</th>
                    <th style="text-align: center;">Played</th>
                    <th style="text-align: center;">Won</th>
                    <th style="text-align: center;">Games (W-L)</th>
                    <th style="text-align: center;">Win %</th>
                </tr>
            </thead>
            <tbody>
                ${tableRows}
            </tbody>
        </table>
    `;

    openPrintWindow("Player Ranking", content);
};

export const printTournamentReport = (
    tournament: Tournament, 
    standings: TournamentStandingEntry[], 
    matches: Match[], 
    getPlayerById: (id: string) => Player | undefined
) => {
    const teams = standings.map(s => s.team);
    const teamsContent = teams.map(pair => `
        <div style="text-align: center; font-weight: bold; padding: 8px; background-color: #f9f9f9; border: 1px solid #eee; border-radius: 10px; font-size: 10px;">
            ${pair[0].name} ${pair[0].surname}<br>&amp;<br>${pair[1].name} ${pair[1].surname}
        </div>
    `).join('');

    const matchesContent = matches.map((match, index) => {
        const t1p1 = getPlayerById(match.team1[0]);
        const t1p2 = getPlayerById(match.team1[1]);
        const t2p1 = getPlayerById(match.team2[0]);
        const t2p2 = getPlayerById(match.team2[1]);
        if (!t1p1 || !t1p2 || !t2p1 || !t2p2) return '';

        const team1Name = `${t1p1.name} ${t1p1.surname} & ${t1p2.name} ${t1p2.surname}`;
        const team2Name = `${t2p1.name} ${t2p1.surname} & ${t2p2.name} ${t2p2.surname}`;
        const score = match.sets.map(s => `${s.team1}-${s.team2}`).join(', ');
        const court = tournament.type === TournamentType.TorneOtto ? `Court ${(index % 2) + 1}` : '-';

        return `
            <tr>
                <td style="text-align: center; width: 15%;">${court}</td>
                <td style="width: 35%; ${match.winner === 'team1' ? 'font-weight: bold;' : ''}">${team1Name}</td>
                <td style="text-align: center; width: 15%; font-weight: bold;">${score}</td>
                <td style="width: 35%; ${match.winner === 'team2' ? 'font-weight: bold;' : ''}">${team2Name}</td>
            </tr>
        `;
    }).join('');

    const standingsContent = standings.map((entry, index) => `
        <tr>
            <td style="text-align: center;">${index + 1}</td>
            <td>${entry.team[0].name} ${entry.team[0].surname} & ${entry.team[1].name} ${entry.team[1].surname}</td>
            <td style="text-align: center;">${entry.points}</td>
            <td style="text-align: center;">${entry.gamesWon}</td>
            <td style="text-align: center;">${entry.gamesLost}</td>
            <td style="text-align: center;">${entry.gameDifference}</td>
        </tr>
    `).join('');

    const content = `
        <div style="text-align: center; margin-bottom: 16px;">
            <h1 style="font-size: 20px; margin: 0;">${tournament.name}</h1>
            <h2 style="font-size: 16px; margin: 0; color: #555; font-weight: normal;">${tournament.type} Report</h2>
            <p style="margin: 4px 0 0 0; color: #777; font-size: 11px;">${tournament.club} - ${new Date(tournament.date).toLocaleDateString()}</p>
        </div>

        <h3>Teams</h3>
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px;">
            ${teamsContent}
        </div>

        <h3>Match Results</h3>
        <table>
            <thead>
                <tr>
                    <th style="text-align: center;">Court</th>
                    <th>Team 1</th>
                    <th style="text-align: center;">Score</th>
                    <th>Team 2</th>
                </tr>
            </thead>
            <tbody>
                ${matchesContent}
            </tbody>
        </table>

        <h3>Final Standings</h3>
        <table>
            <thead>
                <tr>
                    <th style="text-align: center;">Pos</th>
                    <th>Team</th>
                    <th style="text-align: center;">Pts</th>
                    <th style="text-align: center;">GW</th>
                    <th style="text-align: center;">GL</th>
                    <th style="text-align: center;">Diff</th>
                </tr>
            </thead>
            <tbody>
                ${standingsContent}
            </tbody>
        </table>
    `;

    openPrintWindow(`Tournament Report - ${tournament.name}`, content);
};

export const printBlankScoreSheet = (
    tournamentDetails: Pick<Tournament, 'name' | 'club' | 'date' | 'type'>,
    pairs: [Player, Player][],
    matches: Omit<Match, 'id' | 'date' | 'winner' | 'sets'>[],
    getPlayerById: (id: string) => Player | undefined
) => {
    const numPairs = pairs.length;
    // For 6 pairs, create 2 rows of 3. For 4 or less, create one row. For more, cap at 4 per row.
    const gridCols = numPairs <= 4 ? numPairs : (numPairs === 6 ? 3 : 4);

    const teamsContent = pairs.map(pair => `
        <div style="text-align: center; font-weight: bold; padding: 8px; background-color: #f9f9f9; border: 1px solid #eee; border-radius: 10px; font-size: 10px;">
            ${pair[0].name} ${pair[0].surname}<br>&amp;<br>${pair[1].name} ${pair[1].surname}
        </div>
    `).join('');

    const matchesContent = matches.map((match, index) => {
        const t1p1 = getPlayerById(match.team1[0]);
        const t1p2 = getPlayerById(match.team1[1]);
        const t2p1 = getPlayerById(match.team2[0]);
        const t2p2 = getPlayerById(match.team2[1]);
        if (!t1p1 || !t1p2 || !t2p1 || !t2p2) return '';

        const team1Name = `${t1p1.name} ${t1p1.surname} & ${t1p2.name} ${t1p2.surname}`;
        const team2Name = `${t2p1.name} ${t2p1.surname} & ${t2p2.name} ${t2p2.surname}`;
        const court = tournamentDetails.type === TournamentType.TorneOtto ? `Court ${(index % 2) + 1}` : '-';

        return `
            <tr>
                <td style="text-align: center;">${court}</td>
                <td>${team1Name}</td>
                <td style="text-align: center;">
                    <span class="score-box"></span> - <span class="score-box"></span>
                </td>
                <td>${team2Name}</td>
            </tr>
        `;
    }).join('');

    const content = `
        <h1>${tournamentDetails.name} - Score Sheet</h1>
        <h2>${tournamentDetails.club} - ${new Date(tournamentDetails.date).toLocaleDateString()}</h2>

        <h3>Teams</h3>
        <div style="display: grid; grid-template-columns: repeat(${gridCols}, 1fr); gap: 10px; margin-bottom: 16px;">
            ${teamsContent}
        </div>

        <h3>Match Schedule</h3>
        <table>
            <thead>
                <tr>
                    <th style="text-align: center;">Court</th>
                    <th>Team 1</th>
                    <th style="text-align: center;">Score</th>
                    <th>Team 2</th>
                </tr>
            </thead>
            <tbody>
                ${matchesContent}
            </tbody>
        </table>
    `;
    
    openPrintWindow(`Score Sheet - ${tournamentDetails.name}`, content);
};
