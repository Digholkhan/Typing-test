import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
async function seed() {
  const user = await prisma.user.upsert({
    where: { email: "sample@typeflow.local" },
    update: {},
    create: { email: "sample@typeflow.local", name: "steady-keys", passwordHash: await bcrypt.hash("typeflow-demo", 12) }
  });
  const config = JSON.stringify({ mode: "time", amount: 15, punctuation: false, numbers: false, capitalization: false, difficulty: "normal", stopOnError: "off", language: "english" });
  for (let index = 0; index < 8; index += 1) {
    await prisma.result.create({ data: {
      userId: user.id, config, wpm: 45 + index * 2, rawWpm: 48 + index * 2,
      accuracy: 94 + index % 5, consistency: 85 + index, elapsedMs: 15000,
      samples: JSON.stringify([]), resultHash: `seed-${index}-${user.id}`
    } });
  }
  console.log("Seed user: sample@typeflow.local / typeflow-demo");
}
seed().finally(() => prisma.$disconnect());
