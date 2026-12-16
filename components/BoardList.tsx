
"use client";

import {
  Plus,
  Pencil,
  Trash2,
  ListTodo,
} from "lucide-react";

import { useDroppable } from "@dnd-kit/core";

import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

import TaskCard from "@/components/TaskCard";

import type { BoardList as BoardListType } from "@/types";
import type useBoard from "@/hooks/useBoard";

// ==========================================
// Component Types
// ==========================================

interface BoardListProps {
  list: BoardListType;
  manager: ReturnType<typeof useBoard>;
}

// ==========================================
// Board List Component
// ==========================================

export default function BoardList({
  list,
  manager,
}: BoardListProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: list.id,
  });

  const listName = list.title.trim().toLowerCase();

  const completed = listName === "done";

  // ========================================
  // Add Card
  // ========================================

  async function handleAddCard() {
    const title = window.prompt("Enter task title");

    if (!title?.trim()) return;

    await manager.addCard(
      list.id,
      title.trim()
    );
  }

  // ========================================
  // Rename List
  // ========================================

  async function handleRenameList() {
    const title = window.prompt(
      "Enter list name",
      list.title
    );

    if (!title?.trim()) return;

    if (title.trim() === list.title) return;

    await manager.renameList(
      list.id,
      title.trim()
    );
  }

  // ========================================
  // Delete List
  // ========================================

  async function handleDeleteList() {
    const confirmed = window.confirm(
      `Delete "${list.title}" and all its cards?`
    );

    if (!confirmed) return;

    await manager.deleteList(list.id);
  }

  // ========================================
  // Board List UI
  // ========================================

  return (
    <section
      ref={setNodeRef}
      className={`flex w-[320px] shrink-0 flex-col rounded-2xl border p-4 transition-colors ${
        isOver
          ? "border-violet-400 bg-violet-50"
          : "border-gray-200 bg-slate-100"
      }`}
    >
      {/* List Header */}

      <div className="mb-4 flex items-center justify-between gap-2">

        <div className="flex min-w-0 items-center gap-2">

          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
              completed
                ? "bg-green-500"
                : listName === "in progress"
                  ? "bg-violet-500"
                  : "bg-gray-400"
            }`}
          />

          <h2 className="truncate text-sm font-bold text-gray-900">
            {list.title}
          </h2>

          <span className="rounded-full bg-white px-2 py-1 text-xs font-medium text-gray-500">
            {list.cards.length}
          </span>

        </div>

        {/* List Actions */}

        <div className="flex shrink-0 items-center gap-1">

          <button
            type="button"
            onClick={handleRenameList}
            disabled={manager.saving}
            title="Rename list"
            aria-label={`Rename ${list.title}`}
            className="rounded-lg p-1.5 text-gray-500 transition hover:bg-violet-100 hover:text-violet-600 disabled:opacity-50"
          >
            <Pencil size={15} />
          </button>

          <button
            type="button"
            onClick={handleDeleteList}
            disabled={manager.saving}
            title="Delete list"
            aria-label={`Delete ${list.title}`}
            className="rounded-lg p-1.5 text-gray-500 transition hover:bg-red-100 hover:text-red-600 disabled:opacity-50"
          >
            <Trash2 size={15} />
          </button>

        </div>
      </div>

      {/* Sortable Task Cards */}

      <SortableContext
        items={list.cards.map((card) => card.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="min-h-24 space-y-3">

          {list.cards.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              completed={completed}
              onEdit={async (taskId, updates) => {
                await manager.editCard(
                  list.id,
                  taskId,
                  updates
                );
              }}
              onDelete={(taskId) => {
                void manager.deleteCard(
                  list.id,
                  taskId
                );
              }}
            />
          ))}

          {/* Empty List State */}

          {list.cards.length === 0 && (
            <div
              className={`flex min-h-28 flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
                isOver
                  ? "border-violet-400 bg-violet-100"
                  : "border-gray-300 bg-white/50"
              }`}
            >
              <ListTodo
                size={24}
                className="mb-2 text-gray-400"
              />

              <p className="text-sm font-medium text-gray-500">
                {isOver
                  ? "Drop task here"
                  : "No tasks yet"}
              </p>

              <p className="mt-1 text-xs text-gray-400">
                Add a card or drag one here
              </p>
            </div>
          )}

        </div>
      </SortableContext>

      {/* Add Card Button */}

      <button
        type="button"
        onClick={handleAddCard}
        disabled={manager.saving}
        className="mt-4 flex w-full items-center gap-2 rounded-xl px-3 py-3 text-sm font-medium text-gray-600 transition hover:bg-violet-100 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus size={18} />
        Add Card
      </button>

    </section>
  );
}
