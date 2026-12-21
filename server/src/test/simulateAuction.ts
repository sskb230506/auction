import assert from 'node:assert/strict';
import http from 'node:http';
import { io as ioClient, type Socket } from 'socket.io-client';
import { createApp } from '../index.js';
import { setupSocketServer } from '../socket/index.js';
import { auctionEngine } from '../services/auctionEngine.js';
import { prisma } from '../db.js';

async function api<T>(
  baseUrl: string,
  path: string,
  options: { method?: string; token?: string; body?: unknown; isFormData?: boolean } = {},
): Promise<{ status: number; data: T }> {
  const headers: Record<string, string> = {};
  if (options.token) headers['Authorization'] = `Bearer ${options.token}`;

  let body: FormData | string | undefined;
  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? ((await res.json()) as T)
    : ((await res.text()) as unknown as T);
  return { status: res.status, data };
}

function connectSocket(baseUrl: string, token?: string): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const socket = ioClient(baseUrl, {
      transports: ['websocket'],
      auth: token ? { token } : {},
    });
    const timer = setTimeout(() => reject(new Error('Socket connection timeout')), 5000);
    socket.on('connect', () => {
      clearTimeout(timer);
      resolve(socket);
    });
    socket.on('connect_error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

function waitForEvent<T = unknown>(socket: Socket, event: string, timeoutMs = 6000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Timed out waiting for socket event "${event}"`)),
      timeoutMs,
    );
    socket.once(event, (payload: T) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

async function runSimulation() {
  const app = createApp();
  const httpServer = http.createServer(app);
  setupSocketServer(httpServer);
  await auctionEngine.initializeOnStartup();

  await new Promise<void>((resolve) => httpServer.listen(0, resolve));
  const address = httpServer.address();
  assert(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  console.log(`Test server running at ${baseUrl}`);

  const sockets: Socket[] = [];

  try {
    // 1. Authenticate Admin and both Captains
    const adminLogin = await api<{ token: string }>(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { username: 'admin', password: 'admin123' },
    });
    assert.equal(adminLogin.status, 200, 'Admin login should succeed');
    const adminToken = adminLogin.data.token;

    const cap1Login = await api<{ token: string; user: { teamId: string } }>(
      baseUrl,
      '/api/auth/login',
      { method: 'POST', body: { username: 'phani', password: 'phani123' } },
    );
    assert.equal(cap1Login.status, 200, 'Captain 1 (Phani) login should succeed');
    const cap1Token = cap1Login.data.token;
    const team1Id = cap1Login.data.user.teamId;

    const cap2Login = await api<{ token: string; user: { teamId: string } }>(
      baseUrl,
      '/api/auth/login',
      { method: 'POST', body: { username: 'mahesh', password: 'mahesh123' } },
    );
    assert.equal(cap2Login.status, 200, 'Captain 2 (Mahesh) login should succeed');
    const cap2Token = cap2Login.data.token;
    const team2Id = cap2Login.data.user.teamId;

    // Reset auction cleanly before tests
    const resetRes = await api(baseUrl, '/api/admin/auction/reset', {
      method: 'POST',
      token: adminToken,
    });
    assert.equal(resetRes.status, 200);

    // 2. Connect 4 Socket.IO clients (public, admin, captain1, captain2)
    const publicSocket = await connectSocket(baseUrl);
    const adminSocket = await connectSocket(baseUrl, adminToken);
    const cap1Socket = await connectSocket(baseUrl, cap1Token);
    const cap2Socket = await connectSocket(baseUrl, cap2Token);
    sockets.push(publicSocket, adminSocket, cap1Socket, cap2Socket);

    // 3. RBAC enforcement checks
    const unauthBid = await api(baseUrl, '/api/captain/bid', {
      method: 'POST',
      body: {},
    });
    assert.equal(unauthBid.status, 401, 'Unauthenticated bid must fail with 401');

    const capAdminAttempt = await api(baseUrl, '/api/admin/auction/start', {
      method: 'POST',
      token: cap1Token,
    });
    assert.equal(capAdminAttempt.status, 403, 'Captain accessing admin route must fail with 403');

    const adminBidAttempt = await api(baseUrl, '/api/captain/bid', {
      method: 'POST',
      token: adminToken,
      body: {},
    });
    assert.equal(adminBidAttempt.status, 403, 'Admin attempting to bid must fail with 403');

    // 4. Configure fast 3-second countdown and squad size 2 for testing limits
    const cfgRes = await api(baseUrl, '/api/admin/config', {
      method: 'PUT',
      token: adminToken,
      body: {
        defaultPurse: 1000,
        maxSquadSize: 2,
        bidIncrement: 10,
        countdownSeconds: 3,
      },
    });
    assert.equal(cfgRes.status, 200);

    // 5. Bulk CSV upload before starting auction
    const csvForm = new FormData();
    csvForm.append(
      'file',
      new Blob(
        [
          'playerCode,fullName,role,battingStyle,bowlingStyle,basePrice\n' +
            'PLR-999,Test CSV Star,ALL_ROUNDER,Right-hand bat,Right-arm fast,50\n',
        ],
        { type: 'text/csv' },
      ),
      'bulk.csv',
    );
    const bulkRes = await api<{ count: number }>(baseUrl, '/api/admin/players/bulk', {
      method: 'POST',
      token: adminToken,
      body: csvForm,
      isFormData: true,
    });
    assert.equal(bulkRes.status, 201);
    assert.equal(bulkRes.data.count, 1);

    // 6. Start auction & pause & resume
    const startedPromise = waitForEvent(publicSocket, 'auction:started');
    assert.equal((await api(baseUrl, '/api/admin/auction/start', { method: 'POST', token: adminToken })).status, 200);
    await startedPromise;

    const pausedPromise = waitForEvent(publicSocket, 'auction:paused');
    assert.equal((await api(baseUrl, '/api/admin/auction/pause', { method: 'POST', token: adminToken })).status, 200);
    await pausedPromise;

    assert.equal((await api(baseUrl, '/api/admin/auction/start', { method: 'POST', token: adminToken })).status, 200);

    // 7. Bring Player 1 on block & test bidding + simultaneous conflict + timer auto-SOLD
    const p1Promise = waitForEvent<{ player: { id: string; basePrice: number; fullName: string } }>(
      publicSocket,
      'player:current',
    );
    assert.equal(
      (await api(baseUrl, '/api/admin/auction/next-player', { method: 'POST', token: adminToken, body: {} })).status,
      200,
    );
    const p1Event = await p1Promise;
    const basePrice1 = p1Event.player.basePrice;

    // Captain 1 opens bidding at basePrice
    const bid1Promise = waitForEvent<{ amount: number }>(publicSocket, 'bid:placed');
    const cap1Bid = await api<{ bidAmount: number }>(baseUrl, '/api/captain/bid', {
      method: 'POST',
      token: cap1Token,
      body: { amount: basePrice1, expectedCurrentBid: 0 },
    });
    assert.equal(cap1Bid.status, 200);
    assert.equal((await bid1Promise).amount, basePrice1);

    // Captain 1 cannot outbid themselves
    const selfBid = await api(baseUrl, '/api/captain/bid', {
      method: 'POST',
      token: cap1Token,
      body: { amount: basePrice1 + 10 },
    });
    assert.equal(selfBid.status, 400);

    // Captain 2 outbids Captain 1
    const cap2Bid = await api<{ bidAmount: number }>(baseUrl, '/api/captain/bid', {
      method: 'POST',
      token: cap2Token,
      body: { expectedCurrentBid: basePrice1 },
    });
    assert.equal(cap2Bid.status, 200);
    assert.equal(cap2Bid.data.bidAmount, basePrice1 + 10);

    // Simulate simultaneous conflicting bid (stale expectedCurrentBid)
    const staleBid = await api(baseUrl, '/api/captain/bid', {
      method: 'POST',
      token: cap1Token,
      body: { expectedCurrentBid: 0 },
    });
    assert.equal(staleBid.status, 409, 'Stale conflicting bid must be rejected with 409');

    // Captain 1 places winning bid and waits 3s for automatic timer expiry SOLD
    const soldPromise = waitForEvent<{ finalPrice: number; team: { id: string } }>(
      publicSocket,
      'player:sold',
      6000,
    );
    const cap1WinBid = await api<{ bidAmount: number }>(baseUrl, '/api/captain/bid', {
      method: 'POST',
      token: cap1Token,
      body: { expectedCurrentBid: basePrice1 + 10 },
    });
    assert.equal(cap1WinBid.status, 200);

    const soldEvent = await soldPromise;
    assert.equal(soldEvent.team.id, team1Id);
    assert.equal(soldEvent.finalPrice, basePrice1 + 20);
    console.log(`Timer expiry auto-SOLD verified: ${p1Event.player.fullName} -> ${soldEvent.finalPrice} pts`);

    // Verify team1 purse deduction in DB
    const stateAfterP1 = await api<{ teams: Array<{ id: string; remainingPurse: number; squadCount: number }> }>(
      baseUrl,
      '/api/auction/state',
    );
    const t1AfterP1 = stateAfterP1.data.teams.find((t) => t.id === team1Id)!;
    assert.equal(t1AfterP1.remainingPurse, 1000 - soldEvent.finalPrice);
    assert.equal(t1AfterP1.squadCount, 1);

    // 8. Bring Player 2 on block & mark UNSOLD manually, then UNDO
    assert.equal(
      (await api(baseUrl, '/api/admin/auction/next-player', { method: 'POST', token: adminToken, body: {} })).status,
      200,
    );
    const unsoldPromise = waitForEvent(publicSocket, 'player:unsold');
    assert.equal((await api(baseUrl, '/api/admin/auction/unsold', { method: 'POST', token: adminToken })).status, 200);
    await unsoldPromise;

    // Undo Player 2 UNSOLD, then Undo Player 1 SOLD -> verify full refund!
    assert.equal((await api(baseUrl, '/api/admin/auction/undo', { method: 'POST', token: adminToken })).status, 200);
    assert.equal((await api(baseUrl, '/api/admin/auction/undo', { method: 'POST', token: adminToken })).status, 200);

    const stateAfterUndo = await api<{ teams: Array<{ id: string; remainingPurse: number; squadCount: number }> }>(
      baseUrl,
      '/api/auction/state',
    );
    const t1AfterUndo = stateAfterUndo.data.teams.find((t) => t.id === team1Id)!;
    assert.equal(t1AfterUndo.remainingPurse, 1000, 'Undo must restore full purse');
    assert.equal(t1AfterUndo.squadCount, 0, 'Undo must restore squad count to 0');

    // 9. Test Squad Size Limit (maxSquadSize = 2) and Overspend Rejection
    // Win 2 players quickly for Team 1 via manual SOLD
    for (let i = 0; i < 2; i++) {
      await api(baseUrl, '/api/admin/auction/next-player', { method: 'POST', token: adminToken, body: {} });
      await api(baseUrl, '/api/captain/bid', { method: 'POST', token: cap1Token, body: {} });
      await api(baseUrl, '/api/admin/auction/sold', { method: 'POST', token: adminToken });
    }

    // Bring 3rd player; Team 1 must be blocked from bidding due to squad limit = 2
    await api(baseUrl, '/api/admin/auction/next-player', { method: 'POST', token: adminToken, body: {} });
    const squadLimitBid = await api(baseUrl, '/api/captain/bid', {
      method: 'POST',
      token: cap1Token,
      body: {},
    });
    assert.equal(squadLimitBid.status, 400, 'Team at maxSquadSize must be blocked from bidding');

    // Team 2 tries to bid more than remaining purse (1000) -> blocked
    const overspendBid = await api(baseUrl, '/api/captain/bid', {
      method: 'POST',
      token: cap2Token,
      body: { amount: 1500 },
    });
    assert.equal(overspendBid.status, 400, 'Bid exceeding purse must be blocked');

    // Team 2 places valid bid & admin declares SOLD
    const t2ValidBid = await api(baseUrl, '/api/captain/bid', {
      method: 'POST',
      token: cap2Token,
      body: {},
    });
    assert.equal(t2ValidBid.status, 200);
    assert.equal((await api(baseUrl, '/api/admin/auction/sold', { method: 'POST', token: adminToken })).status, 200);

    // 10. Complete Auction & Verify Stats + CSV + PDF Export
    const completedPromise = waitForEvent(publicSocket, 'auction:completed');
    assert.equal((await api(baseUrl, '/api/admin/auction/complete', { method: 'POST', token: adminToken })).status, 200);
    await completedPromise;

    const statsRes = await api<{ stats: { totalPlayersSold: number; averagePlayerPrice: number } }>(
      baseUrl,
      '/api/stats',
    );
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.data.stats.totalPlayersSold, 3);
    assert(statsRes.data.stats.averagePlayerPrice > 0);

    const csvRes = await api<string>(baseUrl, '/api/export/csv');
    assert.equal(csvRes.status, 200);
    assert(csvRes.data.includes('Sequence No,Player ID,Player Name'), 'CSV headers present');

    const pdfFetch = await fetch(`${baseUrl}/api/export/pdf`);
    assert.equal(pdfFetch.status, 200);
    const pdfBytes = Buffer.from(await pdfFetch.arrayBuffer());
    assert(pdfBytes.subarray(0, 4).toString('utf8') === '%PDF', 'PDF binary header valid');

    // Verify captain/public cannot reset auction or delete audit logs
    const capResetAttempt = await api(baseUrl, '/api/admin/auction/reset', {
      method: 'POST',
      token: cap1Token,
    });
    assert.equal(capResetAttempt.status, 403, 'Captain cannot reset auction');

    const pubResetAttempt = await api(baseUrl, '/api/admin/auction/reset', {
      method: 'POST',
    });
    assert.equal(pubResetAttempt.status, 401, 'Public cannot reset auction');

    const capDeleteAuditAttempt = await api(baseUrl, '/api/admin/audit-logs', {
      method: 'DELETE',
      token: cap1Token,
      body: { confirmText: 'DELETE' },
    });
    assert.equal(capDeleteAuditAttempt.status, 403, 'Captain cannot delete audit logs');

    // Admin resets auction and preserves session audit log
    const archiveResetRes = await api<{ archivedSessionNumber: number | null }>(
      baseUrl,
      '/api/admin/auction/reset',
      { method: 'POST', token: adminToken },
    );
    assert.equal(archiveResetRes.status, 200);
    assert(
      archiveResetRes.data.archivedSessionNumber !== null,
      'Resetting completed session must create an audit log entry',
    );

    const stateWithAudit = await api<{
      sessionAudits: Array<{ sessionNumber: number; totalSold: number }>;
    }>(baseUrl, '/api/auction/state');
    assert(
      stateWithAudit.data.sessionAudits.some(
        (a) => a.sessionNumber === archiveResetRes.data.archivedSessionNumber && a.totalSold === 3,
      ),
      'Session audit log must preserve totalSold = 3 from previous session',
    );

    // Deleting audit logs requires explicit DELETE confirmation
    const badClear = await api(baseUrl, '/api/admin/audit-logs', {
      method: 'DELETE',
      token: adminToken,
      body: { confirmText: 'NOPE' },
    });
    assert.equal(badClear.status, 400);

    const goodClear = await api(baseUrl, '/api/admin/audit-logs', {
      method: 'DELETE',
      token: adminToken,
      body: { confirmText: 'DELETE' },
    });
    assert.equal(goodClear.status, 200);

    // Clean up test CSV player & restore config
    await prisma.player.deleteMany({ where: { playerCode: 'PLR-999' } });
    await api(baseUrl, '/api/admin/config', {
      method: 'PUT',
      token: adminToken,
      body: {
        defaultPurse: 1000,
        maxSquadSize: 12,
        bidIncrement: 10,
        countdownSeconds: 10,
      },
    });

    console.log('ALL END-TO-END AUCTION SIMULATION TESTS PASSED!');
  } finally {
    for (const s of sockets) s.disconnect();
    httpServer.close();
    await prisma.$disconnect();
  }
}

runSimulation().catch((err) => {
  console.error('Simulation test failed:', err);
  process.exit(1);
});
