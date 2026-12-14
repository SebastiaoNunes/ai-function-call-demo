import "dotenv/config";
import Anthropic from "@anthropic-ai/sdk";
import { runConversation } from "./loop.js";

async function main() {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("Missing ANTHROPIC_API_KEY. Copy .env.example to .env and add your key.");
    process.exit(1);
  }

  const client = new Anthropic();

  // This question needs BOTH tools, and neither answer is something
  // the model should just guess at: math should be exact, and the
  // model has no built-in sense of "right now".
  const question = "What is 23 multiplied by 47, and what time is it right now in Tokyo?";

  console.log(`User: ${question}`);
  const answer = await runConversation(client, question);
  console.log(`\nFinal answer:\n${answer}`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
