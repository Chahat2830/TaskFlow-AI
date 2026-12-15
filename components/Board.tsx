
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
import TaskCard from "./TaskCard";

import type useBoard from "@/hooks/useBoard";
import type { Task } from "@/types";

type Props = {
  manager: ReturnType<typeof useBoard>;
};

const collisionDetection: CollisionDetection = (args) => {
  if (args.pointerCoordinates) {
    const collisions = pointerWithin(args);

    const cardCollisions = collisions.filter(
      (collision) =>
        args.droppableContainers.find(
          (container) => container.id === collision.id
        )?.data.current?.sortable
    );

    return cardCollisions.length
      ? cardCollisions
      : collisions;
  }

  return closestCorners(args);
};

export default function Board({ manager }: Props) {
  const [activeTask, setActiveTask] = useState<Task | null>(
    null
  );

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

  function handleDragStart(event: DragStartEvent) {
    const task = manager.board?.lists
      .flatMap((list) => list.cards)
      .find((card) => card.id === String(event.active.id));

    setActiveTask(task ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      manager.moveCard(
        String(active.id),
        String(over.id)
      );
    }

    setActiveTask(null);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveTask(null)}
    >
      <div className="flex items-start gap-5 overflow-x-auto pb-6">
        {manager.board.lists.map((list) => (
          <BoardList
            key={list.id}
            list={list}
            onAddCard={manager.addCard}
            onEditCard={manager.editCard}
            onDeleteCard={manager.deleteCard}
            onRenameList={manager.renameList}
            onDeleteList={manager.deleteList}
          />
        ))}

        <button
          className="w-72 shrink-0 flex items-center justify-center gap-2 p-4 border-2 border-dashed border-slate-300 rounded-xl text-slate-600 hover:border-violet-500 hover:text-violet-600"
          onClick={() => {
            const title = prompt("Enter list name");

            if (title?.trim()) {
              manager.addList(title.trim());
            }
          }}
        >
          <Plus size={20} />
          Add New List
        </button>
      </div>

      <DragOverlay dropAnimation={null}>
        {activeTask ? (
          <div className="w-72">
            <TaskCard
              task={activeTask}
              overlay
              onEdit={() => {}}
              onDelete={() => {}}
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
