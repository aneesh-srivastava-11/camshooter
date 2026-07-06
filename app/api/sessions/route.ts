import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// POST /api/sessions — save a completed game session
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      playerName,
      score,
      shotsFired,
      shotsHit,
      accuracy,
      bestStreak,
      avgReactionMs,
      difficultyMax,
      mode,
    } = body;

    // Validate required fields
    if (
      !playerName ||
      score === undefined ||
      shotsFired === undefined ||
      shotsHit === undefined ||
      accuracy === undefined ||
      bestStreak === undefined ||
      difficultyMax === undefined ||
      !mode
    ) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Find or create player
    let player = await prisma.player.findFirst({
      where: { name: playerName },
    });

    if (!player) {
      player = await prisma.player.create({
        data: { name: playerName },
      });
    }

    // Create session
    const session = await prisma.session.create({
      data: {
        playerId: player.id,
        score: Math.round(score),
        shotsFired: Math.round(shotsFired),
        shotsHit: Math.round(shotsHit),
        accuracy: Number(accuracy),
        bestStreak: Math.round(bestStreak),
        avgReactionMs: avgReactionMs ? Math.round(avgReactionMs) : null,
        difficultyMax: Math.round(difficultyMax),
        mode: String(mode),
      },
    });

    return NextResponse.json({ id: session.id }, { status: 201 });
  } catch (error) {
    console.error("Failed to save session:", error);
    return NextResponse.json(
      { error: "Failed to save session" },
      { status: 500 }
    );
  }
}
