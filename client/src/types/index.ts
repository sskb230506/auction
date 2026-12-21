export type UserRole = 'ADMIN' | 'CAPTAIN';
export type PlayerRole = 'BATSMAN' | 'BOWLER' | 'ALL_ROUNDER' | 'WICKETKEEPER';
export type PlayerStatus = 'AVAILABLE' | 'ON_AUCTION' | 'SOLD' | 'UNSOLD';
export type AuctionStatus = 'NOT_STARTED' | 'RUNNING' | 'PAUSED' | 'COMPLETED';
export type BiddingPhase = 'IDLE' | 'LIVE' | 'PAUSED' | 'SOLD_REVEAL' | 'UNSOLD_REVEAL';
export type AuctionResult = 'SOLD' | 'UNSOLD';

export interface Team {
  id: string;
  name: string;
  shortName: string;
  captainName: string;
  primaryColor: string;
  secondaryColor: string;
  initialPurse: number;
  remainingPurse: number;
  totalSpent: number;
  squadCount: number;
  players: Player[];
}

export interface Player {
  id: string;
  playerCode: string;
  fullName: string;
  photoUrl: string | null;
  role: PlayerRole;
  battingStyle: string | null;
  bowlingStyle: string | null;
  basePrice: number;
  soldPrice: number | null;
  status: PlayerStatus;
  teamId: string | null;
  team?: {
    id: string;
    name: string;
    shortName: string;
    primaryColor: string;
  } | null;
  sortOrder: number;
}

export interface AuctionConfig {
  id: string;
  defaultPurse: number;
  maxSquadSize: number;
  bidIncrement: number;
  countdownSeconds: number;
}

export interface AuctionState {
  id: string;
  status: AuctionStatus;
  biddingPhase: BiddingPhase;
  currentPlayerId: string | null;
  currentPlayer: Player | null;
  currentBid: number;
  highestBidderTeamId: string | null;
  highestBidderTeam: Team | null;
  timerEndsAt: string | null;
  timerRemainingMs: number;
  remainingMs: number;
  remainingSeconds: number;
  sequenceCounter: number;
  serverTime: string;
}

export interface BidRecord {
  id: string;
  playerId: string;
  teamId: string;
  amount: number;
  createdAt: string;
  team: {
    id: string;
    name: string;
    shortName: string;
    primaryColor: string;
  };
}

export interface AuctionHistoryItem {
  id: string;
  sequenceNumber: number;
  playerId: string;
  winningTeamId: string | null;
  finalPrice: number;
  basePrice: number;
  result: AuctionResult;
  soldAt: string;
  player: Player;
  winningTeam: Team | null;
}

export interface ActivityItem {
  id: string;
  type: 'BID' | 'SOLD' | 'UNSOLD' | 'AUCTION' | 'PLAYER';
  message: string;
  teamId?: string | null;
  teamName?: string | null;
  teamColor?: string | null;
  amount?: number;
  timestamp: string;
}

export interface AuctionSessionAudit {
  id: string;
  sessionNumber: number;
  resetBy: string;
  totalSold: number;
  totalUnsold: number;
  totalSpent: number;
  mostExpensiveSummary: string | null;
  summaryJson: {
    previousStatus?: string;
    teams?: Array<{
      name: string;
      shortName: string;
      initialPurse: number;
      remainingPurse: number;
      spent: number;
      squadCount: number;
    }>;
    results?: Array<{
      seq: number;
      playerCode: string;
      playerName: string;
      result: AuctionResult;
      teamName: string | null;
      finalPrice: number;
    }>;
  };
  createdAt: string;
}

export interface AudienceComment {
  id: string;
  authorName: string;
  message: string;
  roleLabel: string;
  teamTag: string | null;
  createdAt: string;
}

export interface FullAuctionSnapshot {
  config: AuctionConfig;
  state: AuctionState;
  teams: Team[];
  players: Player[];
  currentBids: BidRecord[];
  history: AuctionHistoryItem[];
  sessionAudits: AuctionSessionAudit[];
  comments: AudienceComment[];
  recentActivity: ActivityItem[];
}

export interface AuthUser {
  userId: string;
  username: string;
  displayName: string;
  role: UserRole;
  teamId: string | null;
  team?: Team | null;
}

export interface AuctionStats {
  mostExpensivePlayer: {
    playerName: string;
    playerCode: string;
    role: PlayerRole;
    price: number;
    teamName: string;
  } | null;
  highestSpendingTeam: {
    teamId: string;
    teamName: string;
    shortName: string;
    captainName: string;
    primaryColor: string;
    initialPurse: number;
    remainingPurse: number;
    totalSpent: number;
    squadCount: number;
  } | null;
  averagePlayerPrice: number;
  totalPlayersSold: number;
  totalPlayersUnsold: number;
  totalRegisteredPlayers: number;
  teamsRemainingPurse: Array<{
    teamId: string;
    teamName: string;
    shortName: string;
    captainName: string;
    primaryColor: string;
    initialPurse: number;
    remainingPurse: number;
    totalSpent: number;
    squadCount: number;
  }>;
}
