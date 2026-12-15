
"use client";

import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import Board from "@/components/Board";
import AISummary from "@/components/AISummary";
import useBoard from "@/hooks/useBoard";

import {
  Plus,
  Pencil,
  Trash2,
  LayoutDashboard,
  CheckCircle2,
  Clock,
  ListTodo,
  Loader2,
  Cloud,
  CloudUpload,
  AlertCircle,
  FolderOpen,
  RefreshCw,
} from "lucide-react";

export default function DashboardPage() {
  const manager = useBoard();

  const {
    board,
    boards,
    activeBoardId,
    setActiveBoardId,
    loading,
    saving,
    error,
  } = manager;

  // ==========================================
  // Board Statistics
  // ==========================================

  const totalTasks =
    board?.lists.reduce(
      (total, list) => total + list.cards.length,
      0
    ) ?? 0;

  const completedTasks =
    board?.lists
      .filter(
        (list) => list.title.toLowerCase() === "done"
      )
      .reduce(
        (total, list) => total + list.cards.length,
        0
      ) ?? 0;

  const inProgressTasks =
    board?.lists
      .filter(
        (list) =>
          list.title.toLowerCase() === "in progress"
      )
      .reduce(
        (total, list) => total + list.cards.length,
        0
      ) ?? 0;

  const progress =
    totalTasks > 0
      ? Math.round(
          (completedTasks / totalTasks) * 100
        )
      : 0;

  // ==========================================
  // Board Actions
  // ==========================================

  async function handleCreateBoard() {
    const title = window.prompt("Enter board name:");

    if (title?.trim()) {
      await manager.addBoard(title);
    }
  }

  async function handleRenameBoard() {
    if (!board) return;

    const title = window.prompt(
      "Enter new board name:",
      board.title
    );

    if (title?.trim()) {
      await manager.renameBoard(title);
    }
  }

  async function handleDeleteBoard() {
    if (!board) return;

    const confirmed = window.confirm(
      `Delete "${board.title}" and all its tasks?`
    );

    if (confirmed) {
      await manager.deleteBoard();
    }
  }

  // ==========================================
  // Dashboard UI
  // ==========================================

  return (
    <div className="flex min-h-screen bg-gray-50">

      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">

        <Navbar />

        <main className="flex-1 p-4 md:p-8">

          {/* Dashboard Header */}

          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">

            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                My Boards
              </h1>

              <p className="mt-1 text-sm text-gray-500">
                Organize, manage and track your projects.
              </p>
            </div>

            <button
              onClick={handleCreateBoard}
              disabled={loading || saving}
              className="flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={18} />
              New Board
            </button>

          </div>

          {/* Loading State */}

          {loading ? (
            <div className="flex min-h-[60vh] flex-col items-center justify-center">

              <Loader2
                size={42}
                className="animate-spin text-violet-600"
              />

              <h2 className="mt-5 text-lg font-semibold text-gray-800">
                Loading your workspace
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Connecting to Supabase database...
              </p>

            </div>
          ) : (
            <>

              {/* Error State */}

              {error && (
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4">

                  <div className="flex items-center gap-3">

                    <AlertCircle
                      size={20}
                      className="text-red-600"
                    />

                    <div>
                      <p className="font-medium text-red-700">
                        Database error
                      </p>

                      <p className="text-sm text-red-600">
                        {error}
                      </p>
                    </div>

                  </div>

                  <button
                    onClick={() => window.location.reload()}
                    className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm text-red-600"
                  >
                    <RefreshCw size={16} />
                    Retry
                  </button>

                </div>
              )}

              {/* Board Selector */}

              {boards.length > 0 && (
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4">

                  <div className="flex flex-wrap items-center gap-3">

                    <LayoutDashboard
                      size={20}
                      className="text-violet-600"
                    />

                    <select
                      value={activeBoardId}
                      disabled={saving}
                      onChange={(e) =>
                        setActiveBoardId(e.target.value)
                      }
                      className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 outline-none focus:border-violet-500"
                    >
                      {boards.map((item) => (
                        <option
                          key={item.id}
                          value={item.id}
                        >
                          {item.title}
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={handleRenameBoard}
                      disabled={saving || !board}
                      title="Rename board"
                      className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      onClick={handleDeleteBoard}
                      disabled={saving || !board}
                      title="Delete board"
                      className="rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 size={17} />
                    </button>

                  </div>

                  {/* Cloud Save Status */}

                  {saving ? (
                    <div className="flex items-center gap-2 text-sm text-violet-600">
                      <CloudUpload
                        size={18}
                        className="animate-pulse"
                      />
                      Saving changes...
                    </div>
                  ) : error ? (
                    <div className="flex items-center gap-2 text-sm text-red-600">
                      <AlertCircle size={18} />
                      Check save status
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-sm text-green-600">
                      <Cloud size={18} />
                      All changes saved
                    </div>
                  )}

                </div>
              )}

              {board ? (
                <>

                  {/* Active Board Header */}

                  <div className="mb-6">

                    <h2 className="text-2xl font-bold text-gray-900">
                      {board.title}
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                      {board.description}
                    </p>

                  </div>

                  {/* Statistics */}

                  <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    <div className="rounded-xl border border-gray-200 bg-white p-5">

                      <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">
                          Total Tasks
                        </p>
                        <ListTodo
                          size={20}
                          className="text-violet-600"
                        />
                      </div>

                      <h3 className="mt-3 text-3xl font-bold text-gray-900">
                        {totalTasks}
                      </h3>

                    </div>

                    <div className="rounded-xl border border-gray-200 bg-white p-5">

                      <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">
                          Completed
                        </p>
                        <CheckCircle2
                          size={20}
                          className="text-green-600"
                        />
                      </div>

                      <h3 className="mt-3 text-3xl font-bold text-gray-900">
                        {completedTasks}
                      </h3>

                    </div>

                    <div className="rounded-xl border border-gray-200 bg-white p-5">

                      <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">
                          In Progress
                        </p>
                        <Clock
                          size={20}
                          className="text-orange-500"
                        />
                      </div>

                      <h3 className="mt-3 text-3xl font-bold text-gray-900">
                        {inProgressTasks}
                      </h3>

                    </div>

                    <div className="rounded-xl border border-gray-200 bg-white p-5">

                      <p className="text-sm text-gray-500">
                        Project Progress
                      </p>

                      <h3 className="mt-2 text-3xl font-bold text-gray-900">
                        {progress}%
                      </h3>

                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
                        <div
                          className="h-full rounded-full bg-violet-600 transition-all duration-300"
                          style={{
                            width: `${progress}%`,
                          }}
                        />
                      </div>

                    </div>

                  </div>

                  {/* AI Summary */}

                  <div className="mb-6">
                  <AISummary
  key={board.id}
  boardId={board.id}
  totalTasks={totalTasks}
  disabled={saving}
/>
                  </div>

                  {/* Kanban Board */}

                  <div
                    aria-busy={saving}
                    className={
                      saving
                        ? "pointer-events-none opacity-75"
                        : ""
                    }
                  >
                    <Board manager={manager} />
                  </div>

                </>
              ) : (
                /* Empty Workspace */

                <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">

                  <div className="rounded-2xl bg-violet-100 p-5">
                    <FolderOpen
                      size={42}
                      className="text-violet-600"
                    />
                  </div>

                  <h2 className="mt-6 text-xl font-bold text-gray-900">
                    No boards yet
                  </h2>

                  <p className="mt-2 max-w-md text-sm text-gray-500">
                    Create your first project board and
                    start organizing your tasks. Your
                    changes will automatically be saved
                    to the cloud.
                  </p>

                  <button
                    onClick={handleCreateBoard}
                    disabled={saving || !!error}
                    className="mt-6 flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-3 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
                  >
                    <Plus size={18} />
                    Create Your First Board
                  </button>

                </div>
              )}

            </>
          )}

        </main>

      </div>

    </div>
  );
}