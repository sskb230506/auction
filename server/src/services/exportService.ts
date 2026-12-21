import { AuctionResult, PlayerStatus } from '@prisma/client';
import PDFDocument from 'pdfkit';
import { prisma } from '../db.js';

export async function getAuctionStats() {
  const [teams, history, players] = await Promise.all([
    prisma.team.findMany({
      orderBy: { createdAt: 'asc' },
      include: {
        players: {
          where: { status: PlayerStatus.SOLD },
        },
      },
    }),
    prisma.auctionHistory.findMany({
      orderBy: { sequenceNumber: 'asc' },
      include: { player: true, winningTeam: true },
    }),
    prisma.player.findMany(),
  ]);

  const soldRecords = history.filter((h) => h.result === AuctionResult.SOLD);
  const unsoldRecords = history.filter((h) => h.result === AuctionResult.UNSOLD);

  const mostExpensive = soldRecords.reduce<(typeof soldRecords)[number] | null>(
    (best, cur) => (!best || cur.finalPrice > best.finalPrice ? cur : best),
    null,
  );

  const teamSpending = teams.map((t) => ({
    teamId: t.id,
    teamName: t.name,
    shortName: t.shortName,
    captainName: t.captainName,
    primaryColor: t.primaryColor,
    initialPurse: t.initialPurse,
    remainingPurse: t.remainingPurse,
    totalSpent: t.initialPurse - t.remainingPurse,
    squadCount: t.players.length,
  }));

  const highestSpendingTeam = teamSpending.reduce<(typeof teamSpending)[number] | null>(
    (best, cur) => (!best || cur.totalSpent > best.totalSpent ? cur : best),
    null,
  );

  const totalSoldValue = soldRecords.reduce((sum, r) => sum + r.finalPrice, 0);
  const averagePlayerPrice =
    soldRecords.length > 0 ? Math.round((totalSoldValue / soldRecords.length) * 100) / 100 : 0;

  return {
    mostExpensivePlayer: mostExpensive
      ? {
          playerName: mostExpensive.player.fullName,
          playerCode: mostExpensive.player.playerCode,
          role: mostExpensive.player.role,
          price: mostExpensive.finalPrice,
          teamName: mostExpensive.winningTeam?.name ?? 'Unknown',
        }
      : null,
    highestSpendingTeam,
    averagePlayerPrice,
    totalPlayersSold: soldRecords.length,
    totalPlayersUnsold: unsoldRecords.length,
    totalRegisteredPlayers: players.length,
    teamsRemainingPurse: teamSpending,
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function generateAuctionCsv(): Promise<string> {
  const history = await prisma.auctionHistory.findMany({
    orderBy: { sequenceNumber: 'asc' },
    include: { player: true, winningTeam: true },
  });

  const headers = [
    'Sequence No',
    'Player ID',
    'Player Name',
    'Role',
    'Base Price',
    'Status',
    'Winning Team',
    'Final Price',
    'Timestamp',
  ];

  const rows = history.map((h) => [
    h.sequenceNumber,
    h.player.playerCode,
    h.player.fullName,
    h.player.role,
    h.basePrice,
    h.result,
    h.winningTeam?.name ?? 'UNSOLD',
    h.finalPrice,
    h.soldAt.toISOString(),
  ]);

  return [headers, ...rows]
    .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
    .join('\r\n');
}

export async function generateAuctionPdfBuffer(): Promise<Buffer> {
  const [stats, history, teams] = await Promise.all([
    getAuctionStats(),
    prisma.auctionHistory.findMany({
      orderBy: { sequenceNumber: 'asc' },
      include: { player: true, winningTeam: true },
    }),
    prisma.team.findMany({
      orderBy: { createdAt: 'asc' },
      include: {
        players: {
          where: { status: PlayerStatus.SOLD },
          orderBy: { soldPrice: 'desc' },
        },
      },
    }),
  ]);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(chunk as Buffer));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc.fontSize(20).fillColor('#0F172A').text('Premier Cricket Auction — Official Results', {
      align: 'center',
    });
    doc
      .fontSize(10)
      .fillColor('#475569')
      .text(`Generated at ${new Date().toLocaleString()}`, { align: 'center' });
    doc.moveDown(1.2);

    // Summary Statistics
    doc.fontSize(13).fillColor('#0F172A').text('Auction Summary');
    doc.moveTo(40, doc.y + 2).lineTo(555, doc.y + 2).stroke('#CBD5E1');
    doc.moveDown(0.5);

    doc.fontSize(10).fillColor('#1E293B');
    doc.text(`Total Players Sold: ${stats.totalPlayersSold}`);
    doc.text(`Total Players Unsold: ${stats.totalPlayersUnsold}`);
    doc.text(`Average Sold Price: ${stats.averagePlayerPrice} pts`);
    doc.text(
      `Most Expensive Player: ${
        stats.mostExpensivePlayer
          ? `${stats.mostExpensivePlayer.playerName} (${stats.mostExpensivePlayer.price} pts — ${stats.mostExpensivePlayer.teamName})`
          : 'N/A'
      }`,
    );
    doc.text(
      `Highest Spending Team: ${
        stats.highestSpendingTeam
          ? `${stats.highestSpendingTeam.teamName} (${stats.highestSpendingTeam.totalSpent} pts spent)`
          : 'N/A'
      }`,
    );
    doc.moveDown(1);

    // Team Squads
    doc.fontSize(13).fillColor('#0F172A').text('Team Purse & Squads');
    doc.moveTo(40, doc.y + 2).lineTo(555, doc.y + 2).stroke('#CBD5E1');
    doc.moveDown(0.5);

    for (const team of teams) {
      const spent = team.initialPurse - team.remainingPurse;
      doc
        .fontSize(11)
        .fillColor('#0F172A')
        .text(
          `${team.name} (${team.shortName}) — Captain: ${team.captainName} | Spent: ${spent} pts | Remaining: ${team.remainingPurse} pts | Squad: ${team.players.length}`,
        );
      if (team.players.length === 0) {
        doc.fontSize(9).fillColor('#64748B').text('  No players purchased.');
      } else {
        for (const p of team.players) {
          doc
            .fontSize(9)
            .fillColor('#334155')
            .text(`  • ${p.fullName} (${p.playerCode}) — ${p.role} — ${p.soldPrice ?? 0} pts`);
        }
      }
      doc.moveDown(0.5);
    }

    // Auction History Table
    doc.moveDown(0.5);
    doc.fontSize(13).fillColor('#0F172A').text('Complete Auction History');
    doc.moveTo(40, doc.y + 2).lineTo(555, doc.y + 2).stroke('#CBD5E1');
    doc.moveDown(0.5);

    if (history.length === 0) {
      doc.fontSize(10).fillColor('#64748B').text('No auction results recorded yet.');
    } else {
      for (const h of history) {
        const line = `#${h.sequenceNumber} | ${h.player.fullName} (${h.player.playerCode}) | Base: ${h.basePrice} | ${
          h.result === AuctionResult.SOLD
            ? `SOLD to ${h.winningTeam?.name ?? 'Team'} for ${h.finalPrice} pts`
            : 'UNSOLD'
        }`;
        doc.fontSize(9).fillColor('#1E293B').text(line);
      }
    }

    doc.end();
  });
}
