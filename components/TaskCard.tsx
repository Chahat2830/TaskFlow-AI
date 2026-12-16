
"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";

import {
  GripVertical,
  Pencil,
  Trash2,
  CalendarDays,
  AlertCircle,
} from "lucide-react";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import TaskEditModal from "@/components/modals/TaskEditModal";

import type { Task } from "@/types";

// ==========================================
// Component Types
// ==========================================

interface TaskCardProps {
  task: Task;
  overlay?: boolean;
  completed?: boolean;

  onEdit?: (
    taskId: string,
    updates: Partial<Omit<Task, "id">>
  ) => Promise<void>;

  onDelete?: (taskId: string) => void;
}

// ==========================================
// Priority Styles
// ==========================================

const priorityStyles = {
  low: "bg-green-100 text-green-700",
  medium: "bg-amber-100 text-amber-700",
  high: "bg-red-100 text-red-700",
};

// ==========================================
// Task Card Component
// ==========================================

export default function TaskCard({
  task,
  overlay = false,
  completed = false,
  onEdit,
  onDelete,
}: TaskCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [today, setToday] = useState("");

  // Calculate the current local date after mounting.
  // Avoids unstable Date values during prerendering.

  useEffect(() => {
    const updateDate = () => {
      const now = new Date();

      const year = now.getFullYear();

      const month = String(
        now.getMonth() + 1
      ).padStart(2, "0");

      const day = String(
        now.getDate()
      ).padStart(2, "0");

      setToday(`${year}-${month}-${day}`);
    };

    updateDate();

    const timer = window.setInterval(
      updateDate,
      60000
    );

    return () => window.clearInterval(timer);
  }, []);

  // ========================================
  // Drag and Drop
  // ========================================

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    disabled: overlay || isEditing,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging && !overlay ? 0.3 : 1,
  };

  // ========================================
  // Task Metadata
  // ========================================

  const priority = task.priority ?? "medium";

  const isOverdue = Boolean(
    !completed &&
    today &&
    task.dueDate &&
    task.dueDate < today
  );

  const formattedDate = task.dueDate
    ? task.dueDate.split("-").reverse().join("/")
    : "";

  // ========================================
  // Task Actions
  // ========================================

  async function handleSave(
    taskId: string,
    updates: Partial<Omit<Task, "id">>
  ) {
    if (!onEdit) {
      throw new Error("Task editing is unavailable.");
    }

    await onEdit(taskId, updates);
  }

  function handleDelete() {
    if (!onDelete) return;

    const confirmed = window.confirm(
      `Delete "${task.title}"?`
    );

    if (confirmed) {
      onDelete(task.id);
    }
  }

  // ========================================
  // Card UI
  // ========================================

  return (
    <>
      <article
        ref={setNodeRef}
        style={style}
        className={`group relative rounded-xl border bg-white p-4 shadow-sm transition-shadow hover:shadow-md ${
          overlay
            ? "rotate-2 border-violet-300 shadow-xl"
            : "border-gray-200"
        }`}
      >
        {/* Card Header */}

        <div className="mb-3 flex items-center justify-between gap-2">

          <div className="flex min-w-0 items-center gap-2">

            {/* Drag Handle */}

            {!overlay && (
              <button
                type="button"
                {...attributes}
                {...listeners}
                aria-label={`Drag ${task.title}`}
                className="touch-none cursor-grab rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-violet-600 active:cursor-grabbing"
              >
                <GripVertical size={17} />
              </button>
            )}

            {/* Priority Badge */}

            <span
              className={`rounded-md px-2 py-1 text-[11px] font-medium capitalize ${priorityStyles[priority]}`}
            >
              {priority} priority
            </span>
          </div>

          {/* Action Buttons */}

          {!overlay && (
            <div className="flex shrink-0 items-center gap-1">

              {onEdit && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  title="Edit task"
                  aria-label={`Edit ${task.title}`}
                  className="rounded-md p-1.5 text-gray-400 transition hover:bg-violet-50 hover:text-violet-600"
                >
                  <Pencil size={15} />
                </button>
              )}

              {onDelete && (
                <button
                  type="button"
                  onClick={handleDelete}
                  title="Delete task"
                  aria-label={`Delete ${task.title}`}
                  className="rounded-md p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Task Title */}

        <h3 className="break-words text-sm font-semibold leading-relaxed text-gray-900">
          {task.title}
        </h3>

        {/* Task Description */}

        {task.description && (
          <p className="mt-2 line-clamp-3 break-words text-xs leading-relaxed text-gray-500">
            {task.description}
          </p>
        )}

        {/* Task Due Date */}

        {task.dueDate && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">

            <div
              className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ${
                isOverdue
                  ? "bg-red-50 text-red-600"
                  : "bg-gray-100 text-gray-600"
              }`}
            >
              <CalendarDays size={14} />
              {formattedDate}
            </div>

            {isOverdue && (
              <span className="flex items-center gap-1 text-[11px] font-medium text-red-600">
                <AlertCircle size={13} />
                Overdue
              </span>
            )}

          </div>
        )}
      </article>

      {/* Task Edit Modal */}

      {isEditing &&
        !overlay &&
        onEdit &&
        createPortal(
          <TaskEditModal
            task={task}
            onClose={() => setIsEditing(false)}
            onSave={handleSave}
          />,
          document.body
        )}
    </>
  );
}
