
"use client";

import {
  LayoutDashboard,
  Cloud,
  Sparkles,
} from "lucide-react";

// ==========================================
// Navbar Component
// ==========================================

export default function Navbar() {
  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between gap-4 border-b border-gray-200 bg-white px-4 sm:px-8">

      {/* Left Section */}

      <div className="flex min-w-0 items-center gap-3">

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600">

          <LayoutDashboard size={22} />

        </div>

        <div className="min-w-0">

          <h1 className="truncate text-lg font-bold text-gray-900">
            Workspace
          </h1>

          <p className="hidden text-xs text-gray-500 sm:block">
            Manage your projects and tasks
          </p>

        </div>

      </div>

      {/* Right Section */}

      <div className="flex items-center gap-3 sm:gap-5">

        {/* Cloud Storage */}

        <div className="hidden items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-2 md:flex">

          <Cloud
            size={16}
            className="text-gray-500"
          />

          <span className="text-xs font-medium text-gray-600">
            Cloud Storage
          </span>

        </div>

        {/* AI Powered */}

        <div className="flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3 py-2">

          <Sparkles
            size={16}
            className="text-violet-600"
          />

          <span className="text-xs font-semibold text-violet-700">
            AI Powered
          </span>

        </div>

        {/* Workspace Avatar */}

        <div
          title="TaskFlow AI Workspace"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-700 text-sm font-bold text-white shadow-sm"
        >
          TF
        </div>

      </div>

    </header>
  );
}
