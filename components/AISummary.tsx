
"use client";

import { useState, useRef } from "react";

import {
  Sparkles,
  Loader2,
  Copy,
  Check,
  AlertCircle,
  RefreshCw,
  ChevronUp,
  ChevronDown,
  Clock,
  Zap,
  Cpu,
} from "lucide-react";

import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

// ==========================================
// Component Interfaces
// ==========================================

interface AISummaryProps {
  boardId: string;
  totalTasks: number;
  disabled?: boolean;
}

interface SummaryResponse {
  success?: boolean;
  boardId?: string;
  summary?: string;
  provider?: string;
  model?: string;
  processingTime?: number;
  generatedAt?: string;
  error?: string;
}

// ==========================================
// AI Summary Component
// ==========================================

export default function AISummary({
  boardId,
  totalTasks,
  disabled = false,
}: AISummaryProps) {
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(true);

  const [generatedAt, setGeneratedAt] = useState("");
  const [processingTime, setProcessingTime] = useState(0);
  const [model, setModel] = useState("");

  const requestInProgress = useRef(false);

  // ==========================================
  // Generate Groq AI Summary
  // ==========================================

  async function generateSummary() {
    if (requestInProgress.current || disabled) {
      return;
    }

    if (!boardId || totalTasks === 0) {
      toast.error("Add at least one task first.");
      return;
    }

    requestInProgress.current = true;

    setLoading(true);
    setError("");
    setCopied(false);
    setExpanded(true);

    try {
      // Retrieve Supabase session

      const {
        data,
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !data.session) {
        throw new Error(
          "Your session has expired. Refresh the page."
        );
      }

      // Send authenticated API request

      const response = await fetch("/api/summary", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",

          Authorization:
            `Bearer ${data.session.access_token}`,
        },

        body: JSON.stringify({
          boardId,
        }),

        cache: "no-store",
      });

      const result: SummaryResponse =
        await response.json();

      // Validate API response

      if (
        !response.ok ||
        !result.success ||
        typeof result.summary !== "string" ||
        !result.summary.trim()
      ) {
        throw new Error(
          result.error ||
            "Unable to generate AI summary."
        );
      }

      if (result.boardId !== boardId) {
        throw new Error("Invalid board response.");
      }

      // Save generated report

      setSummary(result.summary);

      setGeneratedAt(
        result.generatedAt ??
          new Date().toISOString()
      );

      setProcessingTime(
        result.processingTime ?? 0
      );

      setModel(
        result.model ?? "Groq AI"
      );

      toast.success(
        "AI summary generated successfully"
      );

    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong.";

      setError(message);
      toast.error(message);

    } finally {
      setLoading(false);
      requestInProgress.current = false;
    }
  }

  // ==========================================
  // Copy Generated Summary
  // ==========================================

  async function copySummary() {
    if (!summary) return;

    try {
      await navigator.clipboard.writeText(summary);

      setCopied(true);

      toast.success(
        "Summary copied to clipboard"
      );

    } catch {
      toast.error("Unable to copy summary");
    }
  }

  // ==========================================
  // Format Model Name
  // ==========================================

  function getModelName() {
    if (model === "openai/gpt-oss-20b") {
      return "GPT-OSS 20B";
    }

    if (model === "openai/gpt-oss-120b") {
      return "GPT-OSS 120B";
    }

    return model || "Groq AI";
  }

  // ==========================================
  // Format AI Report
  // ==========================================

  function renderSummary(content: string) {
    return content.split("\n").map((line, index) => {
      const text = line.trim();

      if (!text) {
        return (
          <div key={index} className="h-2" />
        );
      }

      // Markdown headings

      if (/^#{1,6}\s/.test(text)) {
        return (
          <h3
            key={index}
            className="mb-3 mt-5 border-l-4 border-violet-500 pl-3 text-base font-bold text-gray-900"
          >
            {text
              .replace(/^#+\s*/, "")
              .replace(/\*\*/g, "")}
          </h3>
        );
      }

      // Markdown bullet points

      if (
        text.startsWith("- ") ||
        text.startsWith("* ")
      ) {
        return (
          <div
            key={index}
            className="mb-2 flex items-start gap-3"
          >
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" />

            <p className="break-words text-sm leading-relaxed text-gray-700">
              {text.slice(2).replace(/\*\*/g, "")}
            </p>
          </div>
        );
      }

      // Regular paragraphs

      return (
        <p
          key={index}
          className="mb-2 break-words text-sm leading-relaxed text-gray-700"
        >
          {text.replace(/\*\*/g, "")}
        </p>
      );
    });
  }

  // ==========================================
  // Component UI
  // ==========================================

  return (
    <section
      aria-busy={loading}
      className="overflow-hidden rounded-xl border border-violet-200 bg-white shadow-sm"
    >

      {/* AI Summary Header */}

      <div className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-violet-50 to-purple-50 p-5">

        <div className="flex items-center gap-3">

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm">
            <Sparkles size={24} />
          </div>

          <div>

            <h2 className="font-semibold text-violet-950">
              AI Board Summary
            </h2>

            <p className="mt-1 text-sm text-violet-600">
              Intelligent project insights powered by Groq.
            </p>

            <div className="mt-2 flex items-center gap-1.5 text-xs text-violet-500">

              <Zap size={13} />

              AI-powered project analysis

            </div>

          </div>

        </div>

        {/* Generate Button */}

        <button
          type="button"
          onClick={generateSummary}
          disabled={
            loading ||
            disabled ||
            totalTasks === 0
          }
          className="flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
        >

          {loading ? (
            <>
              <Loader2
                size={17}
                className="animate-spin"
              />

              Analyzing Board...
            </>
          ) : (
            <>
              {summary ? (
                <RefreshCw size={17} />
              ) : (
                <Sparkles size={17} />
              )}

              {summary
                ? "Regenerate Summary"
                : "Generate AI Summary"}
            </>
          )}

        </button>

      </div>

      {/* Empty Board */}

      {totalTasks === 0 && (
        <div className="border-t border-violet-100 px-5 py-4 text-sm text-gray-500">

          Add tasks to your board to unlock
          AI-powered project insights.

        </div>
      )}

      {/* Data Privacy Notice */}

      <div className="border-t border-violet-100 px-5 py-2 text-xs text-gray-500">

        Generating a summary sends your board and task
        details to Groq. Avoid including sensitive information.

      </div>

      {/* Loading Animation */}

      {loading && (
        <div
          role="status"
          className="border-t border-violet-100 p-6"
        >

          <div className="mb-5 flex items-center gap-3">

            <div className="rounded-xl bg-violet-100 p-3">

              <Loader2
                size={25}
                className="animate-spin text-violet-600"
              />

            </div>

            <div>

              <p className="font-medium text-gray-800">
                Groq AI is analyzing your project
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Reviewing tasks, priorities, progress and risks...
              </p>

            </div>

          </div>

          <div className="animate-pulse space-y-3">

            <div className="h-4 w-3/4 rounded bg-violet-100" />

            <div className="h-4 w-full rounded bg-gray-100" />

            <div className="h-4 w-5/6 rounded bg-gray-100" />

            <div className="h-4 w-2/3 rounded bg-gray-100" />

            <div className="h-4 w-4/5 rounded bg-gray-100" />

          </div>

        </div>
      )}

      {/* Error State */}

      {error && (
        <div
          role="alert"
          className="m-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4"
        >

          <div className="flex items-start gap-3">

            <AlertCircle
              size={20}
              className="mt-0.5 shrink-0 text-red-600"
            />

            <div>

              <p className="text-sm font-semibold text-red-700">
                AI summary failed
              </p>

              <p className="mt-1 text-sm text-red-600">
                {error}
              </p>

              {summary && (
                <p className="mt-2 text-xs text-red-600">
                  The previous report is displayed below.
                </p>
              )}

            </div>

          </div>

          <button
            type="button"
            onClick={generateSummary}
            disabled={
              loading ||
              disabled ||
              totalTasks === 0
            }
            className="flex items-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm text-red-600 hover:bg-red-100 disabled:opacity-50"
          >

            <RefreshCw size={15} />

            Retry

          </button>

        </div>
      )}

      {/* Generated AI Summary */}

      {summary && !loading && (
        <div className="border-t border-violet-100">

          {/* Report Toolbar */}

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">

            <div className="flex items-center gap-2">

              <Sparkles
                size={18}
                className="text-violet-600"
              />

              <h3 className="text-sm font-semibold text-gray-800">
                Project Intelligence Report
              </h3>

            </div>

            <div className="flex items-center gap-2">

              {/* Copy Button */}

              <button
                type="button"
                onClick={copySummary}
                className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50"
              >

                {copied ? (
                  <Check
                    size={15}
                    className="text-green-600"
                  />
                ) : (
                  <Copy size={15} />
                )}

                {copied ? "Copied" : "Copy"}

              </button>

              {/* Expand and Collapse */}

              <button
                type="button"
                onClick={() =>
                  setExpanded((previous) => !previous)
                }
                aria-label={
                  expanded
                    ? "Collapse summary"
                    : "Expand summary"
                }
                aria-expanded={expanded}
                className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
              >

                {expanded ? (
                  <ChevronUp size={17} />
                ) : (
                  <ChevronDown size={17} />
                )}

              </button>

            </div>

          </div>

          {/* Report Content */}

          {expanded && (
            <div className="p-6">

              {renderSummary(summary)}

              {/* AI Report Metadata */}

              <div className="mt-6 grid grid-cols-1 gap-3 border-t border-gray-100 pt-5 sm:grid-cols-3">

                {/* Provider */}

                <div className="rounded-lg bg-gray-50 p-3">

                  <div className="flex items-center gap-2 text-xs text-gray-500">

                    <Zap
                      size={15}
                      className="text-orange-500"
                    />

                    AI Provider

                  </div>

                  <p className="mt-2 text-sm font-semibold text-gray-800">
                    Groq
                  </p>

                </div>

                {/* Model */}

                <div className="rounded-lg bg-gray-50 p-3">

                  <div className="flex items-center gap-2 text-xs text-gray-500">

                    <Cpu
                      size={15}
                      className="text-violet-600"
                    />

                    AI Model

                  </div>

                  <p className="mt-2 break-words text-sm font-semibold text-gray-800">
                    {getModelName()}
                  </p>

                </div>

                {/* Processing Time */}

                <div className="rounded-lg bg-gray-50 p-3">

                  <div className="flex items-center gap-2 text-xs text-gray-500">

                    <Clock
                      size={15}
                      className="text-green-600"
                    />

                    Processing Time

                  </div>

                  <p className="mt-2 text-sm font-semibold text-gray-800">

                    {processingTime > 0
                      ? `${(processingTime / 1000).toFixed(2)}s`
                      : "Unavailable"}

                  </p>

                </div>

              </div>

              {/* Report Footer */}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">

                <div className="flex items-center gap-2 text-xs text-gray-500">

                  <Clock size={14} />

                  Generated:{" "}

                  {generatedAt
                    ? new Date(generatedAt).toLocaleString()
                    : ""}

                </div>

                <span className="flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-medium text-violet-700">

                  <Sparkles size={12} />

                  Powered by Groq

                </span>

              </div>

              {/* AI Disclaimer */}

              <p className="mt-4 text-xs leading-relaxed text-gray-400">

                AI-generated insights may contain errors.
                Review recommendations before taking action.
                Regenerate the summary after updating your board.

              </p>

            </div>
          )}

        </div>
      )}

    </section>
  );
}
