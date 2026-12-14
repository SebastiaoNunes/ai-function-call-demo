# Lesson 4.3 — The Execution Loop

A minimal, from-scratch implementation of the tool-use execution loop: the
core pattern that turns the model from "answers questions" into "can take
action and use the result to keep reasoning."

## What this demonstrates

The model can't run code or know what time it is. When it needs to, it
doesn't answer directly — it asks you to run a tool and tell it the result.
Your program is responsible for:

1. Sending the conversation + the list of available tools to the model.
2. Checking `stop_reason`. If it's `"tool_use"`, the model wants a tool run.
3. Executing every requested tool locally.
4. Appending both the model's request and your tool results back into the
   message history.
5. Calling the model again — repeat until `stop_reason` is no longer
   `"tool_use"`.

This file-by-file:

- `src/tools.ts` — two simple tools (`calculator`, `get_current_time`) plus
  an `executeTool()` dispatcher.
- `src/loop.ts` — `runConversation()`, the reference loop implementation.
- `src/index.ts` — runs a question that needs both tools.

## Setup

```bash
npm install
cp .env.example .env
# edit .env and add your ANTHROPIC_API_KEY
```

## Run

```bash
npm start
```

You'll see each loop iteration logged, including which tool the model
requested, the input it sent, and the result that was returned to it —
followed by the model's final answer.

## Typecheck

```bash
npm run typecheck
```

## Why a max-iteration cap?

`MAX_ITERATIONS` in `loop.ts` is a safety net. If a tool returns something
the model doesn't expect, it can end up asking for the same tool over and
over. The cap turns an infinite (and expensive) loop into a clear error
instead. Lesson 4.8 covers this — and other failure modes — in depth.

> ⚠ **Smart-quote warning:** if you copy code from the companion PDF,
> straight quotes (`"`) can silently become curly quotes (`"` `"`), which
> breaks TypeScript. Copy from these source files instead.

**Model used in this demo:** `claude-sonnet-4-6`
