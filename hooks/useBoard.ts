
"use client";

import { useEffect, useRef, useState } from "react";
import { arrayMove } from "@dnd-kit/sortable";
import { toast } from "sonner";
import type { Board, Task } from "@/types";
import * as db from "@/lib/boardService";

// ==========================================
// Main Board Hook
// ==========================================

export default function useBoard() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [activeBoardId, setActiveBoardId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const busyRef = useRef(false);

  const board = boards.find(
    (b) => b.id === activeBoardId
  );

  // ==========================================
  // Initialize Authentication and Load Boards
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        await db.initializeAuth();

        const savedBoards = await db.fetchBoards();

        if (cancelled) return;

        setBoards(savedBoards);

        const savedId = localStorage.getItem(
          "taskflow-active-board"
        );

        const selectedBoard = savedBoards.find(
          (b) => b.id === savedId
        );

        setActiveBoardId(
          selectedBoard?.id ??
          savedBoards[0]?.id ??
          ""
        );
      } catch (err) {
        if (cancelled) return;

        const message =
          err instanceof Error
            ? err.message
            : "Failed to load boards";

        setError(message);
        toast.error(message);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void initialize();

    return () => {
      cancelled = true;
    };
  }, []);

  // Remember the selected board
  useEffect(() => {
    if (!loading) {
      localStorage.setItem(
        "taskflow-active-board",
        activeBoardId
      );
    }
  }, [activeBoardId, loading]);

  // ==========================================
  // Error and Saving Management
  // ==========================================

  async function runOperation(
    operation: () => Promise<void>,
    successMessage?: string
  ) {
    if (busyRef.current || loading) {
      return;
    }

    busyRef.current = true;
    setSaving(true);
    setError(null);

    try {
      await operation();

      if (successMessage) {
        toast.success(successMessage);
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "object" &&
            err !== null &&
            "message" in err
            ? String(err.message)
            : "Database operation failed";

      setError(message);
      toast.error(message);

      // Restore database state after failure
      try {
        const savedBoards = await db.fetchBoards();

        setBoards(savedBoards);

        setActiveBoardId((current) =>
          savedBoards.some((b) => b.id === current)
            ? current
            : savedBoards[0]?.id ?? ""
        );
      } catch {
        toast.error("Unable to reload database data");
      }
    } finally {
      busyRef.current = false;
      setSaving(false);
    }
  }

  // Update a specific board in local state
  function updateLocalBoard(
    boardId: string,
    updater: (board: Board) => Board
  ) {
    setBoards((previous) =>
      previous.map((b) =>
        b.id === boardId ? updater(b) : b
      )
    );
  }

  // ==========================================
  // Board CRUD Operations
  // ==========================================

  async function addBoard(title: string) {
    const cleanTitle = title.trim();

    if (!cleanTitle) return;

    await runOperation(async () => {
      const newBoard = await db.createBoard(cleanTitle);

      setBoards((previous) => [
        ...previous,
        newBoard,
      ]);

      setActiveBoardId(newBoard.id);
    }, "Board created successfully");
  }

  async function renameBoard(title: string) {
    if (!board || !title.trim()) return;

    const boardId = board.id;

    await runOperation(async () => {
      await db.updateBoard(boardId, {
  title: title.trim(),
});

      updateLocalBoard(boardId, (b) => ({
        ...b,
        title: title.trim(),
      }));
    }, "Board renamed");
  }

  async function deleteBoard() {
    if (!board) return;

    const boardId = board.id;

    await runOperation(async () => {
      await db.deleteBoard(boardId);

      const remaining = boards.filter(
        (b) => b.id !== boardId
      );

      setBoards(remaining);

      setActiveBoardId(
        remaining[0]?.id ?? ""
      );
    }, "Board deleted");
  }

  // ==========================================
  // List CRUD Operations
  // ==========================================

  async function addList(title: string) {
    if (!board || !title.trim()) return;

    const boardId = board.id;

    await runOperation(async () => {
    const newList = await db.createList(
  boardId,
  title.trim()
);  
    
      updateLocalBoard(boardId, (b) => ({
        ...b,
        lists: [...b.lists, newList],
      }));
    }, "List created");
  }

  async function renameList(
    listId: string,
    title: string
  ) {
    if (!board || !title.trim()) return;

    const boardId = board.id;

    await runOperation(async () => {
      await db.updateList(listId, title.trim());

      updateLocalBoard(boardId, (b) => ({
        ...b,
        lists: b.lists.map((list) =>
          list.id === listId
            ? { ...list, title: title.trim() }
            : list
        ),
      }));
    }, "List renamed");
  }

  async function deleteList(listId: string) {
    if (!board) return;

    const boardId = board.id;

    await runOperation(async () => {
      await db.deleteList(listId);

      updateLocalBoard(boardId, (b) => ({
        ...b,
        lists: b.lists.filter(
          (list) => list.id !== listId
        ),
      }));
    }, "List deleted");
  }

  // ==========================================
  // Card CRUD Operations
  // ==========================================

  async function addCard(
    listId: string,
    title: string
  ) {
    if (!board || !title.trim()) return;

    const boardId = board.id;

    const targetList = board.lists.find(
      (list) => list.id === listId
    );

    if (!targetList) return;

    await runOperation(async () => {
      const newCard = await db.createCard(
  listId,
  title.trim()
);

updateLocalBoard(boardId, (b) => ({
  ...b,
  lists: b.lists.map((list) =>
    list.id === listId
      ? {
          ...list,
          cards: [...list.cards, newCard],
        }
      : list
  ),
}));
    }, "Task created");
  }

  
async function editCard(
  listId: string,
  cardId: string,
  changes: Partial<Omit<Task, "id">>
): Promise<void> {
  if (!board) {
    throw new Error("No active board selected.");
  }

  const boardId = board.id;
  const updates = { ...changes };

  // Validate title
  if (updates.title !== undefined) {
    updates.title = updates.title.trim();

    if (!updates.title) {
      throw new Error("Task title is required.");
    }

    if (updates.title.length > 120) {
      throw new Error("Task title is too long.");
    }
  }

  // Validate description
  if (updates.description !== undefined) {
    updates.description = updates.description.trim();

    if (updates.description.length > 2000) {
      throw new Error("Description is too long.");
    }
  }

  // Validate priority
  if (
    updates.priority !== undefined &&
    !["low", "medium", "high"].includes(updates.priority)
  ) {
    throw new Error("Invalid task priority.");
  }

  let saved = false;

  await runOperation(async () => {
    // Save changes to Supabase
    await db.updateCard(cardId, updates);

    // Update local board state
    updateLocalBoard(boardId, (b) => ({
      ...b,
      lists: b.lists.map((list) =>
        list.id === listId
          ? {
              ...list,
              cards: list.cards.map((card) =>
                card.id === cardId
                  ? { ...card, ...updates }
                  : card
              ),
            }
          : list
      ),
    }));

    saved = true;
  }, "Task updated");

  // Keep modal open if saving fails
  if (!saved) {
    throw new Error(
      "Unable to save task. Please try again."
    );
  }
}


  async function deleteCard(
    listId: string,
    cardId: string
  ) {
    if (!board) return;

    const boardId = board.id;

    await runOperation(async () => {
      await db.deleteCard(cardId);

      updateLocalBoard(boardId, (b) => ({
        ...b,
        lists: b.lists.map((list) =>
          list.id === listId
            ? {
              ...list,
              cards: list.cards.filter(
                (card) => card.id !== cardId
              ),
            }
            : list
        ),
      }));
    }, "Task deleted");
  }

  // ==========================================
  // Permanent Drag-and-Drop
  // ==========================================

  async function moveCard(
    cardId: string,
    targetId: string
  ) {
    if (!board || cardId === targetId) return;

    const sourceList = board.lists.find((list) =>
      list.cards.some((card) => card.id === cardId)
    );

    const targetList = board.lists.find(
      (list) =>
        list.id === targetId ||
        list.cards.some((card) => card.id === targetId)
    );

    if (!sourceList || !targetList) return;

    const card = sourceList.cards.find(
      (card) => card.id === cardId
    );

    if (!card) return;

    let updatedBoard: Board;

    // Reorder inside the same list
    if (sourceList.id === targetList.id) {
      const oldIndex = sourceList.cards.findIndex(
        (card) => card.id === cardId
      );

      const newIndex =
        targetId === targetList.id
          ? targetList.cards.length - 1
          : targetList.cards.findIndex(
            (card) => card.id === targetId
          );

      if (newIndex < 0 || oldIndex === newIndex) {
        return;
      }

      updatedBoard = {
        ...board,
        lists: board.lists.map((list) =>
          list.id === sourceList.id
            ? {
              ...list,
              cards: arrayMove(
                list.cards,
                oldIndex,
                newIndex
              ),
            }
            : list
        ),
      };
    } else {
      // Move between different lists
      updatedBoard = {
        ...board,
        lists: board.lists.map((list) => {
          if (list.id === sourceList.id) {
            return {
              ...list,
              cards: list.cards.filter(
                (card) => card.id !== cardId
              ),
            };
          }

          if (list.id === targetList.id) {
            const cards = [...list.cards];

            const targetIndex = cards.findIndex(
              (card) => card.id === targetId
            );

            cards.splice(
              targetIndex >= 0
                ? targetIndex
                : cards.length,
              0,
              card
            );

            return {
              ...list,
              cards,
            };
          }

          return list;
        }),
      };
    }

    // Optimistic UI update and database save
    await runOperation(async () => {
      updateLocalBoard(
        updatedBoard.id,
        () => updatedBoard
      );

      await db.saveCardPositions(updatedBoard);
    });
  }

  // ==========================================
  // Return Board Manager
  // ==========================================

  return {
    boards,
    board,
    activeBoardId,
    setActiveBoardId,

    loading,
    saving,
    error,

    addBoard,
    renameBoard,
    deleteBoard,

    addList,
    renameList,
    deleteList,

    addCard,
    editCard,
    deleteCard,

    moveCard,
  };
}
