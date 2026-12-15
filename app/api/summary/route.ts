
import {
  NextRequest,
  NextResponse,
} from "next/server";

import { createClient } from "@supabase/supabase-js";

import { generateBoardSummary } from "@/lib/groq";

import type { Board, Task } from "@/types";

// ==========================================
// Database Types
// ==========================================

interface CardRow {
  id: string;
  title: string;
  description: string | null;
  priority: Task["priority"];
  due_date: string | null;
  position: number;
}

interface ListRow {
  id: string;
  title: string;
  position: number;
  cards: CardRow[];
}

interface BoardRow {
  id: string;
  title: string;
  description: string | null;
  lists: ListRow[];
}

// ==========================================
// AI Summary API
// ==========================================

export async function POST(request: NextRequest) {
  try {

    // ======================================
    // Validate Authentication Token
    // ======================================

    const authorization =
      request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      return NextResponse.json(
        { error: "Missing authentication token" },
        { status: 401 }
      );
    }

    // ======================================
    // Validate Environment Variables
    // ======================================

    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL;

    const supabaseKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        { error: "Database configuration missing" },
        { status: 500 }
      );
    }

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(
        { error: "Groq API key is not configured" },
        { status: 500 }
      );
    }

    // ======================================
    // Create Authenticated Supabase Client
    // ======================================

    const supabase = createClient(
      supabaseUrl,
      supabaseKey,
      {
        global: {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },

        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    // ======================================
    // Verify Workspace User
    // ======================================

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Invalid or expired session" },
        { status: 401 }
      );
    }

    // Anonymous and registered users are allowed.
    // Board ownership is still verified below.

    // ======================================
    // Validate Request Body
    // ======================================

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request" },
        { status: 400 }
      );
    }

    if (
      typeof body !== "object" ||
      body === null ||
      !("boardId" in body)
    ) {
      return NextResponse.json(
        { error: "Board ID is required" },
        { status: 400 }
      );
    }

    const boardId = body.boardId;

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (
      typeof boardId !== "string" ||
      !uuidPattern.test(boardId)
    ) {
      return NextResponse.json(
        { error: "Invalid board ID" },
        { status: 400 }
      );
    }

    // ======================================
    // Fetch Board and Verify Ownership
    // ======================================

    const {
      data,
      error: boardError,
    } = await supabase
      .from("boards")
      .select("*, lists(*, cards(*))")
      .eq("id", boardId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (boardError) {
      console.error(
        "Board fetch failed:",
        boardError.code
      );

      return NextResponse.json(
        { error: "Unable to load board" },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "Board not found" },
        { status: 404 }
      );
    }

    // ======================================
    // Convert Database Data to Board
    // ======================================

    const row = data as BoardRow;

    const board: Board = {
      id: row.id,
      title: row.title,
      description: row.description ?? "",

      lists: [...(row.lists ?? [])]
        .sort((a, b) => a.position - b.position)
        .map((list) => ({
          id: list.id,
          title: list.title,

          cards: [...(list.cards ?? [])]
            .sort(
              (a, b) => a.position - b.position
            )
            .map((card) => ({
              id: card.id,
              title: card.title,
              description: card.description ?? "",
              priority: card.priority,
              dueDate: card.due_date ?? undefined,
            })),
        })),
    };

    // ======================================
    // Validate Board Content
    // ======================================

    const totalTasks = board.lists.reduce(
      (total, list) => total + list.cards.length,
      0
    );

    if (totalTasks === 0) {
      return NextResponse.json(
        {
          error:
            "Add at least one task before generating an AI summary.",
        },
        { status: 400 }
      );
    }

    if (
      totalTasks > 200 ||
      JSON.stringify(board).length > 50000
    ) {
      return NextResponse.json(
        {
          error:
            "This board is too large for AI analysis.",
        },
        { status: 413 }
      );
    }

    // ======================================
    // Generate Groq AI Summary
    // ======================================

    const startTime = Date.now();

    const summary =
      await generateBoardSummary(board);

    const processingTime =
      Date.now() - startTime;

    console.log(
      `Groq summary generated in ${processingTime}ms`
    );

    // ======================================
    // Return Successful Response
    // ======================================

    return NextResponse.json(
      {
        success: true,
        boardId: board.id,
        summary,
        provider: "Groq",

        model:
          process.env.GROQ_MODEL ||
          "openai/gpt-oss-20b",

        processingTime,

        generatedAt: new Date().toISOString(),
      },
      {
        status: 200,

        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

  } catch (error: unknown) {

    // ======================================
    // Error Handling
    // ======================================

    const status =
      typeof error === "object" &&
      error !== null &&
      "status" in error
        ? Number(error.status)
        : 500;

    const errorName =
      error instanceof Error
        ? error.name
        : "UnknownError";

    console.error(
      "Groq summary generation failed:",
      {
        status,
        name: errorName,
      }
    );

    if (
      status === 408 ||
      errorName === "APIConnectionTimeoutError"
    ) {
      return NextResponse.json(
        {
          error:
            "AI request timed out. Please try again.",
        },
        { status: 504 }
      );
    }

    if (status === 400 || status === 422) {
      return NextResponse.json(
        {
          error:
            "Groq rejected the AI request. Check the model configuration.",
        },
        { status: 502 }
      );
    }

    if (status === 401 || status === 403) {
      return NextResponse.json(
        {
          error:
            "Groq API authentication failed. Check server configuration.",
        },
        { status: 502 }
      );
    }

    if (status === 404) {
      return NextResponse.json(
        {
          error:
            "The configured Groq model is unavailable.",
        },
        { status: 502 }
      );
    }

    if (status === 429) {
      return NextResponse.json(
        {
          error:
            "AI rate limit reached. Please try again later.",
        },
        { status: 429 }
      );
    }

    if (status === 503) {
      return NextResponse.json(
        {
          error:
            "Groq is temporarily unavailable. Please try again later.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        error:
          "Unable to generate AI summary. Please try again.",
      },
      { status: 500 }
    );
  }
}
