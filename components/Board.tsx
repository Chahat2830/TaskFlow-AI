
"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  pointerWithin,
  closestCorners,
  type CollisionDetection,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";

import {
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";

import BoardList from "./BoardList";

import type useBoard from "@/hooks/useBoard";
import type { Task } from "@/types";

// ==========================================
// Component Types
// ==========================================

type Props = {
  manager: ReturnType<typeof useBoard>;
};

// ==========================================
// Collision Detection
// ==========================================

const collisionDetection: CollisionDetection = (args) => {
  if (args.pointerCoordinates) {
    const collisions = pointerWithin(args);

    const validCollisions = collisions.filter(
      (collision) => collision.id !== args.active.id
    );

    const cardCollisions = validCollisions.filter(
      (collision) =>
        args.droppableContainers.find(
          (container) => container.id === collision.id
        )?.data.current?.sortable
    );

    if (cardCollisions.length > 0) {
      return cardCollisions;
    }

    return validCollisions;
  }

  return closestCorners(args).filter(
    (collision) => collision.id !== args.active.id
  );
};

// ==========================================
// Board Component
// ==========================================

export default function Board({ manager }: Props) {
  const [activeTask, setActiveTask] =
    useState<Task | null>(null);

  // ========================================
  // Drag Sensors
  // ========================================

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),

    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // ========================================
  // Drag Start
  // ========================================

  function handleDragStart(event: DragStartEvent) {
    if (manager.saving) {
      return;
    }

    const cardId = String(event.active.id);

    console.log("[DND] Drag started:", cardId);

    const task = manager.board?.lists
      .flatMap((list) => list.cards)
      .find((card) => card.id === cardId);

    if (!task) {
      console.warn("[DND] Task not found:", cardId);
      return;
    }

    setActiveTask(task);
  }

  // ========================================
  // Drag End
  // ========================================

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    setActiveTask(null);

    console.log("[DND] Drag ended:", {
      active: active.id,
      over: over?.id,
      saving: manager.saving,
    });

    try {
      if (!manager.board) {
        console.warn("[DND] No active board");
        return;
      }

      if (manager.saving) {
        toast.warning("Please wait until saving is complete.");
        return;
      }

      if (!over) {
        console.warn("[DND] No valid drop target");
        return;
      }

      const cardId = String(active.id);
      const targetId = String(over.id);

      if (cardId === targetId) {
        console.log("[DND] Same position");
        return;
      }

      const sourceList = manager.board.lists.find(
        (list) =>
          list.cards.some((card) => card.id === cardId)
      );

      const targetList = manager.board.lists.find(
        (list) =>
          list.id === targetId ||
          list.cards.some((card) => card.id === targetId)
      );

      if (!sourceList || !targetList) {
        console.error("[DND] Invalid source or target", {
          sourceList,
          targetList,
        });

        toast.error("Invalid drop destination.");
        return;
      }

      console.log("[DND] Moving task:", {
        cardId,
        targetId,
        from: sourceList.title,
        to: targetList.title,
      });

      await manager.moveCard(cardId, targetId);

      console.log("[DND] Move operation finished");
    } catch (error) {
      console.error("[DND] Move failed:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to move task."
      );
    }
  }

  // ========================================
  // Drag Cancel
  // ========================================

  function handleDragCancel() {
    console.log("[DND] Drag cancelled");
    setActiveTask(null);
  }

  // ========================================
  // Add New List
  // ========================================

  async function handleAddList() {
    if (manager.saving) return;

    const title = window.prompt("Enter list name");

    if (!title?.trim()) return;

    try {
      await manager.addList(title.trim());
    } catch (error) {
      console.error("[BOARD] Add list failed:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to create list."
      );
    }
  }

  // ========================================
  // Empty Board State
  // ========================================

  if (!manager.board) {
    return null;
  }

  // ========================================
  // Board UI
  // ========================================

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="flex items-start gap-5 overflow-x-auto pb-6">

        {/* Board Lists */}

        {manager.board.lists.map((list) => (
          <BoardList
            key={list.id}
            list={list}
            manager={manager}
          />
        ))}

        {/* Add New List */}

        <button
          type="button"
          disabled={manager.saving}
          onClick={handleAddList}
          className="flex w-[320px] shrink-0 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 p-4 text-slate-600 transition hover:border-violet-500 hover:text-violet-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={20} />

          {manager.saving
            ? "Saving..."
            : "Add New List"}
        </button>
      </div>

      {/* Drag Overlay */}

      <DragOverlay dropAnimation={null}>
        {activeTask ? (
          <div className="pointer-events-none w-[320px] rotate-2 rounded-xl border border-violet-300 bg-white p-4 shadow-xl">

            {/* Priority */}

            <span
              className={`inline-block rounded-md px-2 py-1 text-xs font-medium capitalize ${
                activeTask.priority === "high"
                  ? "bg-red-100 text-red-700"
                  : activeTask.priority === "low"
                    ? "bg-green-100 text-green-700"
                    : "bg-amber-100 text-amber-700"
              }`}
            >
              {activeTask.priority} priority
            </span>

            {/* Task Title */}

            <h3 className="mt-3 text-sm font-semibold text-gray-900">
              {activeTask.title}
            </h3>

            {/* Task Description */}

            {activeTask.description && (
              <p className="mt-2 line-clamp-3 text-xs text-gray-500">
                {activeTask.description}
              </p>
            )}

            {/* Due Date */}

            {activeTask.dueDate && (
              <p className="mt-3 text-xs text-gray-500">
                Due: {activeTask.dueDate}
              </p>
            )}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
