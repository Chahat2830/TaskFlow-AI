
"use client";

import {
  CalendarDays,
  Pencil,
  Trash2,
  GripVertical,
} from "lucide-react";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Task } from "@/types";

interface Props {
  task: Task;
  onEdit: () => void;
  onDelete: () => void;
  overlay?: boolean;
}

export default function TaskCard({
  task,
  onEdit,
  onDelete,
  overlay = false,
}: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    disabled: overlay,
  });

  const style = overlay
    ? undefined
    : {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.3 : 1,
      };

  const priorityStyles = {
    low: "bg-green-100 text-green-700",
    medium: "bg-amber-100 text-amber-700",
    high: "bg-red-100 text-red-700",
  };

  return (
    <div
      ref={overlay ? undefined : setNodeRef}
      style={style}
      className={`bg-white border border-slate-200 rounded-xl p-4 transition-shadow ${
        overlay
          ? "shadow-xl ring-2 ring-violet-400"
          : "shadow-sm hover:shadow-md"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            ref={overlay ? undefined : setActivatorNodeRef}
            {...(overlay ? {} : attributes)}
            {...(overlay ? {} : listeners)}
            aria-label="Drag task"
            title="Drag task"
            className="cursor-grab active:cursor-grabbing touch-none text-slate-400 hover:text-violet-600"
          >
            <GripVertical size={18} />
          </button>

          <span
            className={`text-xs px-2 py-1 rounded-md ${priorityStyles[task.priority]}`}
          >
            {task.priority} priority
          </span>
        </div>

        {!overlay && (
          <div className="flex gap-2">
            <button
              onClick={onEdit}
              aria-label="Edit task"
              className="text-slate-400 hover:text-violet-600"
            >
              <Pencil size={15} />
            </button>

            <button
              onClick={onDelete}
              aria-label="Delete task"
              className="text-slate-400 hover:text-red-600"
            >
              <Trash2 size={15} />
            </button>
          </div>
        )}
      </div>

      <h3 className="font-semibold text-slate-900 mt-3 break-words">
        {task.title}
      </h3>

      <p className="text-sm text-slate-500 mt-2 break-words">
        {task.description}
      </p>

      {task.dueDate && (
        <div className="flex items-center gap-2 mt-4 text-xs text-slate-500">
          <CalendarDays size={14} />
          {task.dueDate}
        </div>
      )}
    </div>
  );
}
