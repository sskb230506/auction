import { PrismaClient, PlayerRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const SAMPLE_PLAYERS: Array<{
  playerCode: string;
  fullName: string;
  role: PlayerRole;
  battingStyle?: string;
  bowlingStyle?: string;
  basePrice: number;
  photoUrl?: string;
}> = [
  {
    playerCode: 'PLR-001',
    fullName: 'Sameer',
    role: PlayerRole.BATSMAN,
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm medium',
    basePrice: 100,
  },
  {
    playerCode: 'PLR-002',
    fullName: 'Vinay',
    role: PlayerRole.BOWLER,
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm fast',
    basePrice: 90,
  },
  {
    playerCode: 'PLR-003',
    fullName: 'Goutham',
    role: PlayerRole.ALL_ROUNDER,
    battingStyle: 'Left-hand bat',
    bowlingStyle: 'Slow left-arm orthodox',
    basePrice: 100,
  },
  {
    playerCode: 'PLR-004',
    fullName: 'Bhanu',
    role: PlayerRole.WICKETKEEPER,
    battingStyle: 'Right-hand bat',
    basePrice: 80,
  },
  {
    playerCode: 'PLR-005',
    fullName: 'Azam',
    role: PlayerRole.BATSMAN,
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm offbreak',
    basePrice: 90,
  },
  {
    playerCode: 'PLR-006',
    fullName: 'GVReddy',
    role: PlayerRole.ALL_ROUNDER,
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm fast-medium',
    basePrice: 95,
  },
  {
    playerCode: 'PLR-007',
    fullName: 'Kiriti',
    role: PlayerRole.BOWLER,
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm legbreak',
    basePrice: 80,
  },
  {
    playerCode: 'PLR-008',
    fullName: 'Manoj',
    role: PlayerRole.BATSMAN,
    battingStyle: 'Left-hand bat',
    basePrice: 75,
  },
  {
    playerCode: 'PLR-009',
    fullName: 'Rasool',
    role: PlayerRole.ALL_ROUNDER,
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm offbreak',
    basePrice: 85,
  },
  {
    playerCode: 'PLR-010',
    fullName: 'Bobba',
    role: PlayerRole.BOWLER,
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm medium-fast',
    basePrice: 75,
  },
  {
    playerCode: 'PLR-011',
    fullName: 'Karthik',
    role: PlayerRole.WICKETKEEPER,
    battingStyle: 'Right-hand bat',
    basePrice: 65,
  },
  {
    playerCode: 'PLR-012',
    fullName: 'Praveen',
    role: PlayerRole.BOWLER,
    battingStyle: 'Left-hand bat',
    bowlingStyle: 'Left-arm medium-fast',
    basePrice: 65,
  },
  {
    playerCode: 'PLR-013',
    fullName: 'Sandeep',
    role: PlayerRole.BATSMAN,
    battingStyle: 'Right-hand bat',
    basePrice: 60,
  },
  {
    playerCode: 'PLR-014',
    fullName: 'Naveen',
    role: PlayerRole.ALL_ROUNDER,
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm medium',
    basePrice: 60,
  },
  {
    playerCode: 'PLR-015',
    fullName: 'Harish',
    role: PlayerRole.BOWLER,
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm fast',
    basePrice: 55,
  },
  {
    playerCode: 'PLR-016',
    fullName: 'Vikram',
    role: PlayerRole.BATSMAN,
    battingStyle: 'Left-hand bat',
    bowlingStyle: 'Right-arm offbreak',
    basePrice: 55,
  },
  {
    playerCode: 'PLR-017',
    fullName: 'Teja',
    role: PlayerRole.WICKETKEEPER,
    battingStyle: 'Left-hand bat',
    basePrice: 50,
  },
  {
    playerCode: 'PLR-018',
    fullName: 'Arjun',
    role: PlayerRole.ALL_ROUNDER,
    battingStyle: 'Left-hand bat',
    bowlingStyle: 'Slow left-arm orthodox',
    basePrice: 50,
  },
  {
    playerCode: 'PLR-019',
    fullName: 'Surya',
    role: PlayerRole.BATSMAN,
    battingStyle: 'Right-hand bat',
    basePrice: 45,
  },
  {
    playerCode: 'PLR-020',
    fullName: 'Rakesh',
    role: PlayerRole.BOWLER,
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm legbreak',
    basePrice: 45,
  },
  {
    playerCode: 'PLR-021',
    fullName: 'Chaitanya',
    role: PlayerRole.ALL_ROUNDER,
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm medium',
    basePrice: 40,
  },
  {
    playerCode: 'PLR-022',
    fullName: 'Tarun',
    role: PlayerRole.BOWLER,
    battingStyle: 'Left-hand bat',
    bowlingStyle: 'Left-arm orthodox',
    basePrice: 40,
  },
];

async function main() {
  console.log('Seeding Cricket Auction database...');

  const config = await prisma.auctionConfig.upsert({
    where: { id: 'singleton' },
    update: {},
    create: {
      id: 'singleton',
      defaultPurse: 1000,
      maxSquadSize: 12,
      bidIncrement: 10,
      countdownSeconds: 10,
    },
  });

  // Cleanly reset seed entities so old sample teams/captains/players are replaced
  await prisma.auctionState.upsert({
    where: { id: 'singleton' },
    update: {
      status: 'NOT_STARTED',
      biddingPhase: 'IDLE',
      currentPlayerId: null,
      currentBid: 0,
      highestBidderTeamId: null,
      timerEndsAt: null,
      timerRemainingMs: config.countdownSeconds * 1000,
      sequenceCounter: 0,
    },
    create: {
      id: 'singleton',
      status: 'NOT_STARTED',
      biddingPhase: 'IDLE',
      currentBid: 0,
      timerRemainingMs: config.countdownSeconds * 1000,
      sequenceCounter: 0,
    },
  });

  await prisma.auctionHistory.deleteMany({});
  await prisma.bid.deleteMany({});
  await prisma.player.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.team.deleteMany({});

  const team1 = await prisma.team.create({
    data: {
      name: 'Phani Phantom',
      shortName: 'PP',
      captainName: 'Phani',
      primaryColor: '#3B82F6',
      secondaryColor: '#1D4ED8',
      initialPurse: config.defaultPurse,
      remainingPurse: config.defaultPurse,
    },
  });

  const team2 = await prisma.team.create({
    data: {
      name: 'Mahesh Maverics',
      shortName: 'MM',
      captainName: 'Mahesh',
      primaryColor: '#F59E0B',
      secondaryColor: '#B45309',
      initialPurse: config.defaultPurse,
      remainingPurse: config.defaultPurse,
    },
  });

  const adminHash = await bcrypt.hash('admin123', 10);
  const phaniHash = await bcrypt.hash('phani123', 10);
  const maheshHash = await bcrypt.hash('mahesh123', 10);

  await prisma.user.create({
    data: {
      username: 'admin',
      passwordHash: adminHash,
      displayName: 'Chief Auctioneer',
      role: 'ADMIN',
    },
  });

  await prisma.user.create({
    data: {
      username: 'phani',
      passwordHash: phaniHash,
      displayName: 'Phani (Phani Phantom)',
      role: 'CAPTAIN',
      teamId: team1.id,
    },
  });

  await prisma.user.create({
    data: {
      username: 'mahesh',
      passwordHash: maheshHash,
      displayName: 'Mahesh (Mahesh Maverics)',
      role: 'CAPTAIN',
      teamId: team2.id,
    },
  });

  for (let i = 0; i < SAMPLE_PLAYERS.length; i++) {
    const p = SAMPLE_PLAYERS[i];
    await prisma.player.create({
      data: {
        playerCode: p.playerCode,
        fullName: p.fullName,
        role: p.role,
        battingStyle: p.battingStyle ?? null,
        bowlingStyle: p.bowlingStyle ?? null,
        basePrice: p.basePrice,
        photoUrl: p.photoUrl ?? null,
        status: 'AVAILABLE',
        sortOrder: i + 1,
      },
    });
  }

  console.log(
    `Seed completed successfully: Phani Phantom & Mahesh Maverics, 3 users, ${SAMPLE_PLAYERS.length} players.`,
  );
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
