
import { supabase } from "@/lib/supabase";
import type { Board, BoardList, Task } from "@/types";
import type { User } from "@supabase/supabase-js";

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
// Automatic Anonymous Authentication
// ==========================================

let authPromise: Promise<User> | null = null;

export async function initializeAuth(): Promise<User> {
  if (authPromise) {
    return authPromise;
  }

  authPromise = (async () => {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) {
      throw new Error(sessionError.message);
    }

    if (session) {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error || !user) {
        throw new Error(
          error?.message || "Invalid session."
        );
      }

      return user;
    }

    const { data, error } =
      await supabase.auth.signInAnonymously();

    if (error || !data.user) {
      throw new Error(
        error?.message ||
        "Unable to initialize workspace."
      );
    }

    return data.user;
  })();

  try {
    return await authPromise;
  } finally {
    authPromise = null;
  }
}

// ==========================================
// Database Mapping
// ==========================================

function mapCard(card: CardRow): Task {
  return {
    id: card.id,
    title: card.title,
    description: card.description ?? "",
    priority: card.priority,
    dueDate: card.due_date ?? undefined,
  };
}

function mapList(list: ListRow): BoardList {
  return {
    id: list.id,
    title: list.title,
    cards: [...(list.cards ?? [])]
      .sort((a, b) => a.position - b.position)
      .map(mapCard),
  };
}

function mapBoard(board: BoardRow): Board {
  return {
    id: board.id,
    title: board.title,
    description: board.description ?? "",
    lists: [...(board.lists ?? [])]
      .sort((a, b) => a.position - b.position)
      .map(mapList),
  };
}

// ==========================================
// Fetch Boards
// ==========================================

export async function fetchBoards(): Promise<Board[]> {
  const user = await initializeAuth();

  const { data, error } = await supabase
    .from("boards")
    .select("*, lists(*, cards(*))")
    .eq("user_id", user.id)
    .order("created_at", {
      ascending: true,
    });

  if (error) {
    throw new Error(error.message);
  }

  return ((data ?? []) as BoardRow[]).map(mapBoard);
}

// ==========================================
// Create Board
// ==========================================

export async function createBoard(
  title: string,
  description = ""
): Promise<Board> {
  const user = await initializeAuth();

  const { data, error } = await supabase
    .from("boards")
    .insert({
      user_id: user.id,
      title,
      description,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  const { data: lists, error: listError } =
    await supabase
      .from("lists")
      .insert([
        {
          board_id: data.id,
          title: "To Do",
          position: 0,
        },
        {
          board_id: data.id,
          title: "In Progress",
          position: 1,
        },
        {
          board_id: data.id,
          title: "Done",
          position: 2,
        },
      ])
      .select();

  if (listError) {
    const { error: cleanupError } = await supabase
      .from("boards")
      .delete()
      .eq("id", data.id);

    if (cleanupError) {
      console.error("Board cleanup failed.");
    }

    throw new Error(listError.message);
  }

  return {
    id: data.id,
    title: data.title,
    description: data.description ?? "",
    lists: (lists ?? [])
      .sort((a, b) => a.position - b.position)
      .map((list) => ({
        id: list.id,
        title: list.title,
        cards: [],
      })),
  };
}

// ==========================================
// Update Board
// ==========================================

export async function updateBoard(
  boardId: string,
  updates: Partial<
    Pick<Board, "title" | "description">
  >
): Promise<void> {
  const { error } = await supabase
    .from("boards")
    .update(updates)
    .eq("id", boardId)
    .select("id")
    .single();

  if (error) {
    throw new Error(error.message);
  }
}

// ==========================================
// Delete Board
// ==========================================

export async function deleteBoard(
  boardId: string
): Promise<void> {
  const { error } = await supabase
    .from("boards")
    .delete()
    .eq("id", boardId)
    .select("id")
    .single();

  if (error) {
    throw new Error(error.message);
  }
}

// ==========================================
// Create List
// ==========================================

export async function createList(
  boardId: string,
  title: string
): Promise<BoardList> {
  const { data: lastList, error: positionError } =
    await supabase
      .from("lists")
      .select("position")
      .eq("board_id", boardId)
      .order("position", {
        ascending: false,
      })
      .limit(1)
      .maybeSingle();

  if (positionError) {
    throw new Error(positionError.message);
  }

  const position =
    (lastList?.position ?? -1) + 1;

  const { data, error } = await supabase
    .from("lists")
    .insert({
      board_id: boardId,
      title,
      position,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return {
    id: data.id,
    title: data.title,
    cards: [],
  };
}

// ==========================================
// Update List
// ==========================================

export async function updateList(
  listId: string,
  title: string
): Promise<void> {
  const { error } = await supabase
    .from("lists")
    .update({ title })
    .eq("id", listId)
    .select("id")
    .single();

  if (error) {
    throw new Error(error.message);
  }
}

// ==========================================
// Delete List
// ==========================================

export async function deleteList(
  listId: string
): Promise<void> {
  const { error } = await supabase
    .from("lists")
    .delete()
    .eq("id", listId)
    .select("id")
    .single();

  if (error) {
    throw new Error(error.message);
  }
}

// ==========================================
// Create Card
// ==========================================

export async function createCard(
  listId: string,
  title: string
): Promise<Task> {
  const { data: lastCard, error: positionError } =
    await supabase
      .from("cards")
      .select("position")
      .eq("list_id", listId)
      .order("position", {
        ascending: false,
      })
      .limit(1)
      .maybeSingle();

  if (positionError) {
    throw new Error(positionError.message);
  }

  const position =
    (lastCard?.position ?? -1) + 1;

  const { data, error } = await supabase
    .from("cards")
    .insert({
      list_id: listId,
      title,
      description: "",
      priority: "medium",
      position,
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapCard(data as CardRow);
}

// ==========================================
// Update Card
// ==========================================

export async function updateCard(
  cardId: string,
  updates: Partial<Omit<Task, "id">>
): Promise<void> {
  const payload: {
    title?: string;
    description?: string;
    priority?: Task["priority"];
    due_date?: string | null;
  } = {};

  if (updates.title !== undefined) {
    payload.title = updates.title;
  }

  if (updates.description !== undefined) {
    payload.description = updates.description;
  }

  if (updates.priority !== undefined) {
    payload.priority = updates.priority;
  }

  if ("dueDate" in updates) {
    payload.due_date = updates.dueDate || null;
  }

  if (Object.keys(payload).length === 0) {
    return;
  }

  const { error } = await supabase
    .from("cards")
    .update(payload)
    .eq("id", cardId)
    .select("id")
    .single();

  if (error) {
    throw new Error(error.message);
  }
}

// ==========================================
// Delete Card
// ==========================================

export async function deleteCard(
  cardId: string
): Promise<void> {
  const { error } = await supabase
    .from("cards")
    .delete()
    .eq("id", cardId)
    .select("id")
    .single();

  if (error) {
    throw new Error(error.message);
  }
}

// ==========================================
// Save Drag-and-Drop Card Positions
// ==========================================

export async function saveCardPositions(
  board: Board
): Promise<void> {
  const cards = board.lists.flatMap((list) =>
    list.cards.map((card, position) => ({
      id: card.id,
      list_id: list.id,
      position,
    }))
  );

  if (cards.length === 0) {
    return;
  }

  const { error } = await supabase.rpc(
    "move_cards",
    {
      p_board_id: board.id,
      p_cards: cards,
    }
  );

  if (error) {
    throw new Error(error.message);
  }
}
