import type Anthropic from "@anthropic-ai/sdk";

/**
 * Two simple tools for this lesson:
 *  - calculator: evaluates a basic arithmetic expression
 *  - get_current_time: returns the current date/time in a given timezone
 *
 * Keeping the tools simple keeps the focus where it belongs for this
 * lesson: on the LOOP itself, not on what the tools do internally.
 */
export const tools: Anthropic.Tool[] = [
  {
    name: "calculator",
    description:
      "Evaluate a basic arithmetic expression containing numbers, +, -, *, /, and parentheses. " +
      "Always use this tool for math instead of computing the answer yourself.",
    input_schema: {
      type: "object",
      properties: {
        expression: {
          type: "string",
          description: "The arithmetic expression to evaluate, e.g. '23 * 47'",
        },
      },
      required: ["expression"],
    },
  },
  {
    name: "get_current_time",
    description: "Get the current date and time in a given IANA timezone.",
    input_schema: {
      type: "object",
      properties: {
        timezone: {
          type: "string",
          description:
            "IANA timezone name, e.g. 'America/Sao_Paulo' or 'Asia/Tokyo'. Defaults to UTC if omitted.",
        },
      },
      required: [],
    },
  },
];

function safeCalculate(expression: string): string {
  // Only allow digits, basic operators, parentheses and whitespace.
  // This is a teaching-grade guard, not a production-grade sandbox.
  if (!/^[0-9+\-*/().\s]+$/.test(expression)) {
    throw new Error("Expression contains characters that are not allowed.");
  }
  // eslint-disable-next-line no-new-func
  const result = Function(`"use strict"; return (${expression});`)();
  if (typeof result !== "number" || !Number.isFinite(result)) {
    throw new Error("Expression did not evaluate to a finite number.");
  }
  return String(result);
}

function getCurrentTime(timezone?: string): string {
  const tz = timezone && timezone.trim() ? timezone : "UTC";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "full",
    timeStyle: "long",
    timeZone: tz,
  }).format(new Date());
}

/**
 * Executes a single tool call and returns its result as a string.
 * Errors are caught and returned as text (not thrown) so the loop can
 * hand them back to the model as a tool_result instead of crashing.
 * (The full error-handling story is Lesson 4.8 — this is the minimum
 * needed so the loop in this lesson doesn't blow up on a bad input.)
 */
export async function executeTool(name: string, input: unknown): Promise<string> {
  try {
    switch (name) {
      case "calculator": {
        const { expression } = input as { expression: string };
        return safeCalculate(expression);
      }
      case "get_current_time": {
        const { timezone } = input as { timezone?: string };
        return getCurrentTime(timezone);
      }
      default:
        return `Error: unknown tool "${name}"`;
    }
  } catch (err) {
    return `Error: ${err instanceof Error ? err.message : String(err)}`;
  }
}
