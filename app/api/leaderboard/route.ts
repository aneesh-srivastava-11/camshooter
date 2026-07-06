import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/leaderboard?mode=endless&limit=10 — fetch top scores
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode") || "endless";
    const limit = Math.min(
      50,
      Math.max(1, parseInt(searchParams.get("limit") || "10", 10))
    );

    const entries = await prisma.leaderboard.findMany({
      where: { mode },
      orderBy: { score: "desc" },
      take: limit,
    });

    return NextResponse.json({ entries });
  } catch (error) {
    console.error("Failed to fetch leaderboard:", error);
    return NextResponse.json(
      { error: "Failed to fetch leaderboard" },
      { status: 500 }
    );
  }
}

// POST /api/leaderboard — submit a high score
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { playerName, score, mode } = body;

    if (!playerName || score === undefined || !mode) {
      return NextResponse.json(
        { error: "Missing required fields: playerName, score, mode" },
        { status: 400 }
      );
    }

    if (typeof playerName !== "string" || playerName.trim().length === 0) {
      return NextResponse.json(
        { error: "Invalid player name" },
        { status: 400 }
      );
    }

    if (!["endless", "timeattack", "precision"].includes(mode)) {
      return NextResponse.json(
        { error: "Invalid mode. Must be: endless, timeattack, or precision" },
        { status: 400 }
      );
    }

    const entry = await prisma.leaderboard.create({
      data: {
        playerName: playerName.trim().slice(0, 20),
        score: Math.round(Math.max(0, score)),
        mode: String(mode),
      },
    });

    return NextResponse.json({ id: entry.id }, { status: 201 });
  } catch (error) {
    console.error("Failed to submit to leaderboard:", error);
    return NextResponse.json(
      { error: "Failed to submit score" },
      { status: 500 }
    );
  }
}
