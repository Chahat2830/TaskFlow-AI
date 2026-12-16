
"use client";

import { useState, useRef } from "react";
import type { FormEvent } from "react";

import {
  X,
  Flag,
  CalendarDays,
  FileText,
  Save,
  Loader2,
  AlertCircle,
  SquarePen,
} from "lucide-react";

import type { Task } from "@/types";

// ==========================================
// Component Types
// ==========================================

interface TaskEditModalProps {
  task: Task;
  onClose: () => void;
  onSave: (
    taskId: string,
    updates: Partial<Omit<Task, "id">>
  ) => Promise<void>;
}

const priorities = [
  {
    value: "low",
    label: "Low",
    active:
      "border-green-500 bg-green-50 text-green-700",
    inactive:
      "border-gray-200 text-gray-500 hover:bg-green-50",
  },
  {
    value: "medium",
    label: "Medium",
    active:
      "border-amber-500 bg-amber-50 text-amber-700",
    inactive:
      "border-gray-200 text-gray-500 hover:bg-amber-50",
  },
  {
    value: "high",
    label: "High",
    active:
      "border-red-500 bg-red-50 text-red-700",
    inactive:
      "border-gray-200 text-gray-500 hover:bg-red-50",
  },
] as const;

// ==========================================
// Task Edit Modal
// ==========================================

export default function TaskEditModal({
  task,
  onClose,
  onSave,
}: TaskEditModalProps) {
  const [title, setTitle] = useState(task.title);

  const [description, setDescription] = useState(
    task.description ?? ""
  );

  const [priority, setPriority] =
    useState<Task["priority"]>(
      task.priority ?? "medium"
    );

  const [dueDate, setDueDate] = useState(
    task.dueDate ?? ""
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submitting = useRef(false);

  // ========================================
  // Save Task
  // ========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (submitting.current) return;

    setError("");

    if (!title.trim()) {
      setError("Task title is required.");
      return;
    }

    if (title.trim().length > 120) {
      setError(
        "Task title cannot exceed 120 characters."
      );
      return;
    }

    if (description.length > 2000) {
      setError(
        "Description cannot exceed 2000 characters."
      );
      return;
    }

    submitting.current = true;
    setSaving(true);

    try {
      await onSave(task.id, {
        title: title.trim(),
        description: description.trim(),
        priority,
        dueDate: dueDate || undefined,
      });

      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save task. Please try again."
      );
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  // ========================================
  // Modal UI
  // ========================================

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          !submitting.current
        ) {
          onClose();
        }
      }}
      onKeyDown={(event) => {
        if (
          event.key === "Escape" &&
          !submitting.current
        ) {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-edit-title"
        className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        {/* Header */}

        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
              <SquarePen size={22} />
            </div>

            <div>
              <h2
                id="task-edit-title"
                className="text-xl font-bold text-gray-900"
              >
                Edit Task
              </h2>

              <p className="text-sm text-gray-500">
                Update your task information
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close task editor"
            className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
          >
            <X size={22} />
          </button>
        </div>

        {/* Form */}

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="space-y-6 overflow-y-auto px-6 py-6">

            {/* Error Message */}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                <AlertCircle
                  size={18}
                  className="mt-0.5 shrink-0"
                />

                <span>{error}</span>
              </div>
            )}

            {/* Task Title */}

            <div>
              <label
                htmlFor="task-title"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Task Title
                <span className="ml-1 text-red-500">
                  *
                </span>
              </label>

              <input
                id="task-title"
                type="text"
                value={title}
                onChange={(event) =>
                  setTitle(event.target.value)
                }
                placeholder="Enter task title"
                maxLength={120}
                required
                autoFocus
                disabled={saving}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100 disabled:bg-gray-50"
              />

              <p className="mt-1 text-right text-xs text-gray-400">
                {title.length}/120
              </p>
            </div>

            {/* Description */}

            <div>
              <label
                htmlFor="task-description"
                className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700"
              >
                <FileText size={16} />
                Description
              </label>

              <textarea
                id="task-description"
                value={description}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                placeholder="Describe the task, requirements or important notes..."
                rows={5}
                maxLength={2000}
                disabled={saving}
                className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100 disabled:bg-gray-50"
              />

              <p className="mt-1 text-right text-xs text-gray-400">
                {description.length}/2000
              </p>
            </div>

            {/* Priority */}

            <fieldset disabled={saving}>
              <legend className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-700">
                <Flag size={16} />
                Priority
              </legend>

              <div className="grid grid-cols-3 gap-3">
                {priorities.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={
                      priority === item.value
                    }
                    onClick={() =>
                      setPriority(item.value)
                    }
                    className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 px-3 py-4 text-sm font-semibold transition ${
                      priority === item.value
                        ? item.active
                        : item.inactive
                    }`}
                  >
                    <Flag size={19} />
                    {item.label}
                  </button>
                ))}
              </div>
            </fieldset>

            {/* Due Date */}

            <div>
              <label
                htmlFor="task-due-date"
                className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700"
              >
                <CalendarDays size={16} />
                Due Date
              </label>

              <input
                id="task-due-date"
                type="date"
                value={dueDate}
                onChange={(event) =>
                  setDueDate(event.target.value)
                }
                disabled={saving}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100 disabled:bg-gray-50"
              />

              {dueDate && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setDueDate("")}
                  className="mt-2 text-xs font-medium text-red-500 hover:text-red-700"
                >
                  Remove due date
                </button>
              )}

              <p className="mt-2 text-xs text-gray-400">
                Optional — set a deadline for this task.
              </p>
            </div>
          </div>

          {/* Footer */}

          <div className="flex items-center justify-end gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-medium text-gray-600 transition hover:bg-gray-100 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving || !title.trim()}
              className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2
                    size={17}
                    className="animate-spin"
                  />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={17} />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
