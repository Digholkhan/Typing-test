import http from "node:http";
import crypto from "node:crypto";
import path from "node:path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(process.cwd(), ".env") });
dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { rateLimit } from "express-rate-limit";
import { Server as SocketServer } from "socket.io";
import { PrismaClient } from "@prisma/client";
import { ResultInputSchema, TestConfigSchema, validateTimingSamples } from "@typeflow/shared";
import { z } from "zod";

const app = express();
const httpServer = http.createServer(app);
const io = new SocketServer(httpServer, { cors: { origin: process.env.WEB_ORIGIN ?? "http://localhost:5173", credentials: true } });
const prisma = new PrismaClient();
const port = Number(process.env.PORT ?? 4000);
const jwtSecret = process.env.JWT_SECRET ?? "development-only-change-this-secret";

app.use(helmet());
app.use(cors({ origin: process.env.WEB_ORIGIN ?? "http://localhost:5173", credentials: true }));
app.use(express.json({ limit: "256kb" }));
app.use(cookieParser());
app.use("/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false }));
app.use("/results", rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false }));

type AuthRequest = express.Request & { userId?: string };
function userFromRequest(request: express.Request): string | undefined {
  const token = request.cookies?.typeflow;
  if (!token) return undefined;
  try { return (jwt.verify(token, jwtSecret) as jwt.JwtPayload).sub; }
  catch { return undefined; }
}
function requireAuth(request: AuthRequest, response: express.Response, next: express.NextFunction) {
  const userId = userFromRequest(request);
  if (!userId) { response.status(401).json({ error: "Authentication required" }); return; }
  request.userId = userId;
  next();
}
function safeUser(user: { id: string; email: string; name: string }) {
  return { id: user.id, email: user.email, name: user.name };
}
function setSession(response: express.Response, userId: string) {
  const token = jwt.sign({}, jwtSecret, { subject: userId, expiresIn: "7d" });
  response.cookie("typeflow", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 7 * 86400000, path: "/" });
}

app.get("/health", (_request, response) => response.json({ status: "ok" }));
app.post("/auth/register", async (request, response) => {
  const parsed = z.object({ email: z.string().email().max(254), name: z.string().trim().min(1).max(40), password: z.string().min(8).max(128) }).safeParse(request.body);
  if (!parsed.success) { response.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }); return; }
  try {
    const user = await prisma.user.create({ data: { email: parsed.data.email.toLowerCase(), name: parsed.data.name, passwordHash: await bcrypt.hash(parsed.data.password, 12) } });
    setSession(response, user.id);
    response.status(201).json({ user: safeUser(user) });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") { response.status(409).json({ error: "An account with that email already exists" }); return; }
    response.status(500).json({ error: "Could not create account" });
  }
});
app.post("/auth/login", async (request, response) => {
  const parsed = z.object({ email: z.string().email(), password: z.string().min(1).max(128) }).safeParse(request.body);
  if (!parsed.success) { response.status(400).json({ error: "Enter a valid email and password" }); return; }
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) { response.status(401).json({ error: "Email or password is incorrect" }); return; }
  setSession(response, user.id);
  response.json({ user: safeUser(user) });
});
app.post("/auth/logout", (_request, response) => { response.clearCookie("typeflow", { httpOnly: true, sameSite: "lax", path: "/" }); response.json({ ok: true }); });
app.get("/auth/me", async (request, response) => {
  const userId = userFromRequest(request);
  if (!userId) { response.json({ user: null }); return; }
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, name: true } });
  response.json({ user });
});

app.post("/results", requireAuth, async (request: AuthRequest, response) => {
  const parsed = ResultInputSchema.safeParse(request.body);
  if (!parsed.success) { response.status(400).json({ error: "Invalid result data" }); return; }
  const input = parsed.data;
  if (input.samples.length < 5 || !validateTimingSamples(input.keystrokeTimes.map((at) => ({ at }))) || input.keystrokeTimes.some((at) => at > input.elapsedMs)) {
    response.status(400).json({ error: "Insufficient or implausible timing samples" }); return;
  }
  const configKey = JSON.stringify(input.config);
  const resultHash = crypto.createHash("sha256").update(`${request.userId}:${configKey}:${input.wpm}:${input.elapsedMs}:${JSON.stringify(input.samples)}`).digest("hex");
  const result = await prisma.result.create({ data: {
    userId: request.userId!, config: configKey, wpm: input.wpm, rawWpm: input.rawWpm,
    accuracy: input.accuracy, consistency: input.consistency, elapsedMs: input.elapsedMs,
    samples: JSON.stringify(input.samples), resultHash
  } });
  const previous = await prisma.personalBest.findUnique({ where: { userId_configKey: { userId: request.userId!, configKey } } });
  if (!previous || input.wpm > previous.wpm) {
    await prisma.personalBest.upsert({ where: { userId_configKey: { userId: request.userId!, configKey } }, create: { userId: request.userId!, configKey, wpm: input.wpm, resultId: result.id }, update: { wpm: input.wpm, resultId: result.id } });
  }
  response.status(201).json({ id: result.id, resultHash });
});
app.get("/results", requireAuth, async (request: AuthRequest, response) => {
  const page = Math.max(1, Number(request.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(request.query.limit) || 20));
  const [results, total] = await Promise.all([
    prisma.result.findMany({ where: { userId: request.userId }, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit }),
    prisma.result.count({ where: { userId: request.userId } })
  ]);
  response.json({ results: results.map((item) => ({ ...item, config: JSON.parse(item.config), samples: JSON.parse(item.samples), resultHash: undefined })), page, limit, total });
});
app.get("/stats/summary", requireAuth, async (request: AuthRequest, response) => {
  const [count, aggregate, bests, streak] = await Promise.all([
    prisma.result.count({ where: { userId: request.userId } }),
    prisma.result.aggregate({ where: { userId: request.userId }, _avg: { wpm: true }, _sum: { elapsedMs: true } }),
    prisma.personalBest.findMany({ where: { userId: request.userId }, orderBy: { wpm: "desc" }, take: 10 }),
    prisma.dailyStreak.findUnique({ where: { userId: request.userId } })
  ]);
  response.json({ testsCompleted: count, timeTypingMs: aggregate._sum.elapsedMs ?? 0, averageWpm: aggregate._avg.wpm ?? 0, bests, streak: streak?.currentStreak ?? 0 });
});
app.get("/leaderboard", async (request, response) => {
  const period = z.enum(["daily", "weekly", "alltime"]).catch("daily").parse(request.query.period);
  const mode = TestConfigSchema.shape.mode.safeParse(request.query.mode);
  const config = mode.success ? { contains: `"mode":"${mode.data}"` } : undefined;
  const since = period === "daily" ? new Date(Date.now() - 86400000) : period === "weekly" ? new Date(Date.now() - 7 * 86400000) : undefined;
  const rows = await prisma.result.findMany({ where: { ...(since ? { createdAt: { gte: since } } : {}), ...(config ? { config } : {}) }, orderBy: { wpm: "desc" }, take: 100, include: { user: { select: { name: true } } } });
  response.json(rows.map(({ user, wpm, accuracy, createdAt, config: configJson }) => ({ name: user.name, wpm, accuracy, createdAt, config: JSON.parse(configJson) })));
});
app.get("/settings", requireAuth, async (request: AuthRequest, response) => {
  const user = await prisma.user.findUnique({ where: { id: request.userId }, select: { name: true, email: true, themes: true } });
  response.json({ settings: user?.themes.map((theme) => ({ name: theme.name, variables: JSON.parse(theme.variables) })) ?? [] });
});
app.put("/settings", requireAuth, async (request: AuthRequest, response) => {
  const parsed = z.object({ themes: z.array(z.object({ name: z.string().min(1).max(40), variables: z.record(z.string(), z.string().regex(/^#[0-9a-f]{6}$/i)) })).max(10) }).safeParse(request.body);
  if (!parsed.success) { response.status(400).json({ error: "Invalid settings" }); return; }
  await prisma.$transaction([
    prisma.theme.deleteMany({ where: { userId: request.userId } }),
    prisma.theme.createMany({ data: parsed.data.themes.map((theme) => ({ userId: request.userId!, name: theme.name, variables: JSON.stringify(theme.variables) })) })
  ]);
  response.json({ ok: true });
});
app.get("/quotes/random", (_request, response) => response.json({ quote: "A little patience can change the whole journey." }));

type RacePlayer = { id: string; name: string; progress: number; ready: boolean };
const rooms = new Map<string, { players: Map<string, RacePlayer>; startedAt?: number }>();
io.on("connection", (socket) => {
  socket.on("race:create", (name: string, callback: (roomCode: string) => void) => {
    const code = crypto.randomBytes(3).toString("hex").toUpperCase();
    const room = { players: new Map<string, RacePlayer>() };
    room.players.set(socket.id, { id: socket.id, name: String(name).slice(0, 24), progress: 0, ready: false });
    rooms.set(code, room);
    socket.join(code);
    callback(code);
    io.to(code).emit("race:state", { code, players: [...room.players.values()] });
  });
  socket.on("race:join", ({ code, name }: { code: string; name: string }, callback: (ok: boolean) => void) => {
    const room = rooms.get(String(code).toUpperCase());
    if (!room || room.players.size >= 4 || room.startedAt) { callback(false); return; }
    room.players.set(socket.id, { id: socket.id, name: String(name).slice(0, 24), progress: 0, ready: false });
    socket.join(code.toUpperCase());
    callback(true);
    io.to(code.toUpperCase()).emit("race:state", { code: code.toUpperCase(), players: [...room.players.values()] });
  });
  socket.on("race:ready", (code: string) => {
    const room = rooms.get(code);
    const player = room?.players.get(socket.id);
    if (!room || !player) return;
    player.ready = true;
    if ([...room.players.values()].length >= 2 && [...room.players.values()].every((item) => item.ready)) {
      room.startedAt = Date.now() + 3000;
      io.to(code).emit("race:start", { startsAt: room.startedAt });
    }
  });
  socket.on("race:progress", ({ code, progress }: { code: string; progress: number }) => {
    const room = rooms.get(code);
    const player = room?.players.get(socket.id);
    if (!room?.startedAt || !player || Date.now() < room.startedAt || !Number.isFinite(progress) || progress < player.progress || progress > 100) return;
    player.progress = progress;
    io.to(code).emit("race:state", { code, players: [...room.players.values()] });
    if (progress === 100) io.to(code).emit("race:finish", { playerId: socket.id });
  });
  socket.on("disconnect", () => {
    for (const [code, room] of rooms) {
      if (room.players.delete(socket.id)) {
        if (!room.players.size) rooms.delete(code);
        else io.to(code).emit("race:state", { code, players: [...room.players.values()] });
      }
    }
  });
});

app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  console.error(error);
  response.status(500).json({ error: "Internal server error" });
});

httpServer.listen(port, () => console.log(`TypeFlow API listening on http://localhost:${port}`));
