import Anthropic from "@anthropic-ai/sdk";
import { tools, executeTool } from "./tools.js";

const MODEL = "claude-sonnet-4-6";
const MAX_ITERATIONS = 5;

/**
 * The execution loop, step by step:
 *
 *   1. Send the conversation so far to the model, along with the list
 *      of tools it's allowed to use.
 *   2. Look at why the model stopped (`stop_reason`).
 *      - If it's NOT "tool_use", the model is done talking. Return its
 *        final text answer.
 *      - If it IS "tool_use", the model wants to run one or more tools
 *        before it can continue.
 *   3. Execute every requested tool locally and collect the results.
 *   4. Append the model's request AND your tool results to the message
 *      history, then go back to step 1.
 *
 * This repeats until the model stops asking for tools (or we hit a
 * safety cap — see MAX_ITERATIONS). That cap matters: without it, a
 * model stuck in a bad pattern (or a tool that keeps returning
 * something unexpected) could loop forever and burn tokens.
 */
export async function runConversation(
  client: Anthropic,
  userMessage: string
): Promise<string> {
  const messages: Anthropic.MessageParam[] = [
    { role: "user", content: userMessage },
  ];

  for (let iteration = 1; iteration <= MAX_ITERATIONS; iteration++) {
    console.log(`\n--- Loop iteration ${iteration} ---`);

    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      tools,
      messages,
    });

    // Record exactly what the model said — including any tool_use
    // blocks — before doing anything else. The API requires the full
    // assistant turn to be present in history for the next call.
    messages.push({ role: "assistant", content: response.content });

    if (response.stop_reason !== "tool_use") {
      const finalText = response.content
        .filter((block): block is Anthropic.TextBlock => block.type === "text")
        .map((block) => block.text)
        .join("\n");
      console.log("Model is done — no more tools requested.");
      return finalText;
    }

    // The model can request more than one tool in the same turn
    // (parallel tool calls — covered in Lesson 4.4). Handle all of them.
    const toolUseBlocks = response.content.filter(
      (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
    );

    const toolResults: Anthropic.ToolResultBlockParam[] = [];

    for (const block of toolUseBlocks) {
      console.log(`Model requested tool: ${block.name}(${JSON.stringify(block.input)})`);
      const result = await executeTool(block.name, block.input);
      console.log(`Tool result: ${result}`);

      toolResults.push({
        type: "tool_result",
        tool_use_id: block.id,
        content: result,
      });
    }

    // Tool results travel back to the model as a "user" turn.
    messages.push({ role: "user", content: toolResults });
  }

  throw new Error(
    `Exceeded max iterations (${MAX_ITERATIONS}) without reaching a final answer. ` +
      `This usually means a tool is returning something the model doesn't expect — check the logs above.`
  );
}
