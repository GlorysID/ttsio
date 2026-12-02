import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { isStaff } from "@/lib/roles";
import { rateLimit } from "@/lib/rate-limit";
import { generateModuleWords } from "@/lib/ai";
import { GenerateModuleInputSchema } from "@/lib/ai/schema";
import { normalizeAnswer } from "@/lib/crossword";

// Gemini calls can take ~120s worst case (2 x 60s timeouts).
export const maxDuration = 150;

export async function POST(req: NextRequest) {
  try {
    // ── Auth ──────────────────────────────────────────────────────────────────
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }
    const role = session.user.role;
    if (!isStaff(role)) {
      return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
    }

    if (!rateLimit(`ai:${session.user.id}`, 5, 60_000)) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan AI. Tunggu sebentar." },
        { status: 429 },
      );
    }

    // ── Validate body ─────────────────────────────────────────────────────────
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Body tidak valid JSON." }, { status: 400 });
    }

    const parsed = GenerateModuleInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Input tidak valid.", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    // ── Generate words via AI (with automatic template fallback) ──────────────
    const aiResult = await generateModuleWords(parsed.data);

    // The AI layer ALWAYS returns a usable module (AI or curated template).
    // Only a truly empty payload is treated as a hard failure.
    if (!aiResult.data || !Array.isArray(aiResult.data.words) || aiResult.data.words.length === 0) {
      console.error("[generate-module] empty payload", aiResult.ok, aiResult.source);
      return NextResponse.json(
        { error: "Master kata tidak tersedia. Coba lagi." },
        { status: 500 },
      );
    }

    const { moduleTitle, description, words } = aiResult.data;
    const usingFallback = aiResult.source === "fallback";

    // The client builds the grid itself (CreateModuleForm), so no server layout here.
    const placedWords = words.map((w) => ({ answer: normalizeAnswer(w.answer), clue: w.clue }));

    const warnings: string[] = [];
    if (usingFallback) {
      // Surface the reason without leaking SDK internals.
      const reason = aiResult.ok ? "" : aiResult.error;
      warnings.unshift(
        `AI tidak tersedia — memakai template kurikulum.${reason ? ` ${reason}` : ""}`,
      );
    }

    // Fallback template is still a SUCCESS: return HTTP 200 + usable module.
    return NextResponse.json({
      ok: true,
      source: usingFallback ? "fallback" : "ai",
      code: usingFallback && !aiResult.ok ? aiResult.code : undefined,
      module: {
        title: moduleTitle,
        description,
        words: placedWords,
      },
      warnings,
    });
  } catch (err) {
    console.error("[generate-module]", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan server." },
      { status: 500 },
    );
  }
}
