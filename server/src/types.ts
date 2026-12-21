import { UserRole } from '@prisma/client';
import type { Request } from 'express';

export interface AuthPayload {
  userId: string;
  username: string;
  displayName: string;
  role: UserRole;
  teamId: string | null;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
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
