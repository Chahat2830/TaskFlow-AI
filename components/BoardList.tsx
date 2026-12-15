
"use client";

import { Plus, Pencil, Trash2 } from "lucide-react";
import { useDroppable } from "@dnd-kit/core";

import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

import type {
  BoardList as ListType,
  Task,
} from "@/types";

import TaskCard from "./TaskCard";

interface Props {
  list: ListType;
  onAddCard: (listId: string, title: string) => void;
  onEditCard: (
    listId: string,
    cardId: string,
    changes: Partial<Omit<Task, "id">>
  ) => void;
  onDeleteCard: (listId: string, cardId: string) => void;
  onRenameList: (listId: string, title: string) => void;
  onDeleteList: (listId: string) => void;
}

export default function BoardList({
  list,
  onAddCard,
  onEditCard,
  onDeleteCard,
  onRenameList,
  onDeleteList,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: list.id,
  });

  return (
    <section
      ref={setNodeRef}
      className={`w-80 shrink-0 rounded-xl p-4 border-2 transition-colors ${
        isOver
          ? "bg-violet-50 border-violet-400"
          : "bg-slate-100 border-transparent"
      }`}
    >
      <div className="flex items-center gap-2 mb-4">
        <h2 className="font-semibold text-slate-800 break-words min-w-0">
          {list.title}
        </h2>

        <span className="bg-slate-200 text-xs px-2 py-1 rounded-full">
          {list.cards.length}
        </span>

        <button
          aria-label="Rename list"
          className="ml-auto text-slate-500 hover:text-violet-600"
          onClick={() => {
            const title = prompt("List name", list.title);

            if (title?.trim()) {
              onRenameList(list.id, title.trim());
            }
          }}
        >
          <Pencil size={16} />
        </button>

        <button
          aria-label="Delete list"
          className="text-slate-500 hover:text-red-600"
          onClick={() => {
            if (confirm("Delete this list and all its cards?")) {
              onDeleteList(list.id);
            }
          }}
        >
          <Trash2 size={16} />
        </button>
      </div>

      <SortableContext
        items={list.cards.map((card) => card.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="space-y-3 min-h-24">
          {list.cards.length === 0 && (
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center text-sm text-slate-400">
              Drop a card here
            </div>
          )}

          {list.cards.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={() => {
                const title = prompt("Task title", task.title);

                if (!title?.trim()) return;

                const description = prompt(
                  "Description",
                  task.description
                );

                if (description === null) return;

                const priority = prompt(
                  "Priority: low, medium or high",
                  task.priority
                );

                if (
                  priority !== "low" &&
                  priority !== "medium" &&
                  priority !== "high"
                ) return;

                onEditCard(list.id, task.id, {
                  title: title.trim(),
                  description,
                  priority,
                });
              }}
              onDelete={() => {
                if (confirm("Delete this task?")) {
                  onDeleteCard(list.id, task.id);
                }
              }}
            />
          ))}
        </div>
      </SortableContext>

      <button
        className="flex items-center gap-2 w-full mt-4 p-2 rounded-lg text-slate-600 hover:bg-slate-200"
        onClick={() => {
          const title = prompt("Enter task title");

          if (title?.trim()) {
            onAddCard(list.id, title.trim());
          }
        }}
      >
        <Plus size={18} />
        Add Card
      </button>
    </section>
  );
}
