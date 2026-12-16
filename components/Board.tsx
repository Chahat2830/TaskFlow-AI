
"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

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

    const cardCollisions = collisions.filter(
      (collision) =>
        args.droppableContainers.find(
          (container) =>
            container.id === collision.id
        )?.data.current?.sortable
    );

    return cardCollisions.length
      ? cardCollisions
      : collisions;
  }

  return closestCorners(args);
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

  if (!manager.board) return null;

  // ========================================
  // Drag Start
  // ========================================

  function handleDragStart(event: DragStartEvent) {
    const task = manager.board?.lists
      .flatMap((list) => list.cards)
      .find(
        (card) =>
          card.id === String(event.active.id)
      );

    setActiveTask(task ?? null);
  }

  // ========================================
  // Drag End
  // ========================================

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (
      over &&
      active.id !== over.id &&
      !manager.saving
    ) {
      void manager.moveCard(
        String(active.id),
        String(over.id)
      );
    }

    setActiveTask(null);
  }

  // ========================================
  // Add New List
  // ========================================

  async function handleAddList() {
    const title = window.prompt(
      "Enter list name"
    );

    if (!title?.trim()) return;

    await manager.addList(title.trim());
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
      onDragCancel={() => setActiveTask(null)}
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
          Add New List
        </button>

      </div>

      {/* Static Drag Overlay */}

      <DragOverlay dropAnimation={null}>
        {activeTask ? (
          <div className="w-[320px] rotate-2 rounded-xl border border-violet-300 bg-white p-4 shadow-xl">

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

            <h3 className="mt-3 text-sm font-semibold text-gray-900">
              {activeTask.title}
            </h3>

            {activeTask.description && (
              <p className="mt-2 line-clamp-3 text-xs text-gray-500">
                {activeTask.description}
              </p>
            )}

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
