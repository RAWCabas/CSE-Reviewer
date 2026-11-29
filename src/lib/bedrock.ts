import { z } from "zod";
import {
  BedrockRuntimeClient,
  InvokeModelCommand,
} from "@aws-sdk/client-bedrock-runtime";
import {
  getAwsRegion,
  getBedrockModelId,
  getBedrockFallbackModelId,
} from "@/lib/config";
import { AppError } from "@/lib/errors";

export interface IBedrockClient {
  invokeJsonPrompt(params: {
    modelId: string;
    systemPrompt: string;
    userPrompt: string;
    maxTokens?: number;
  }): Promise<string>;
}

/**
 * Extracts a JSON object or array substring from raw LLM text output.
 */
export function extractJsonFromText(text: string): string {
  const trimmed = text.trim();
  if (
    (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
    (trimmed.startsWith("[") && trimmed.endsWith("]"))
  ) {
    return trimmed;
  }

  const codeBlockMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (codeBlockMatch?.[1]) {
    return codeBlockMatch[1].trim();
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  return trimmed;
}

class AwsBedrockRuntimeAdapter implements IBedrockClient {
  private client: BedrockRuntimeClient | null = null;

  private getClient(): BedrockRuntimeClient {
    if (!this.client) {
      this.client = new BedrockRuntimeClient({
        region: getAwsRegion(),
      });
    }
    return this.client;
  }

  async invokeJsonPrompt({
    modelId,
    systemPrompt,
    userPrompt,
    maxTokens = 1500,
  }: {
    modelId: string;
    systemPrompt: string;
    userPrompt: string;
    maxTokens?: number;
  }): Promise<string> {
    const isNova = modelId.includes("amazon.nova");
    const strictSystem = `${systemPrompt}\n\nIMPORTANT: Output ONLY valid JSON matching the requested shape. Do not wrap in markdown or add commentary.`;

    const payload = isNova
      ? {
          system: [{ text: strictSystem }],
          messages: [{ role: "user", content: [{ text: userPrompt }] }],
          inferenceConfig: {
            max_new_tokens: maxTokens,
            temperature: 0.25,
          },
        }
      : {
          anthropic_version: "bedrock-2023-05-31",
          max_tokens: maxTokens,
          temperature: 0.25,
          system: strictSystem,
          messages: [{ role: "user", content: userPrompt }],
        };

    const command = new InvokeModelCommand({
      modelId,
      contentType: "application/json",
      accept: "application/json",
      body: JSON.stringify(payload),
    });

    const response = await this.getClient().send(command);
    const decoded = new TextDecoder().decode(response.body);
    const parsed = JSON.parse(decoded);

    if (isNova) {
      return (
        parsed.output?.message?.content?.[0]?.text ||
        parsed.content?.[0]?.text ||
        ""
      );
    }
    return parsed.content?.[0]?.text || "";
  }
}

let customTestBedrockClient: IBedrockClient | null = null;
const defaultAwsAdapter = new AwsBedrockRuntimeAdapter();

export function setBedrockClientForTest(client: IBedrockClient | null) {
  customTestBedrockClient = client;
}

export function getActiveBedrockClient(): IBedrockClient {
  return customTestBedrockClient || defaultAwsAdapter;
}

function isThrottlingError(err: unknown): boolean {
  const name = (err as { name?: string })?.name || "";
  const msg = (err as { message?: string })?.message || "";
  return (
    name.includes("Throttling") ||
    name.includes("TooManyRequests") ||
    name.includes("ServiceUnavailable") ||
    msg.toLowerCase().includes("throttl")
  );
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Single AI invocation entry point (Section 7.4):
 * - Primary model: BEDROCK_MODEL_ID (default: apac.amazon.nova-lite-v1:0 in ap-southeast-2)
 * - Automatic backup model: BEDROCK_FALLBACK_MODEL_ID (default: anthropic.claude-3-5-haiku-20241022-v1:0)
 * - Enforces max_tokens, bounded exponential backoff on throttling (max 3 tries, never loops forever),
 *   and validates parsed JSON strictly against the provided Zod schema.
 */
export async function invokeBedrockStructured<T>({
  systemPrompt,
  userPrompt,
  schema,
  maxTokens = 1500,
}: {
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  maxTokens?: number;
}): Promise<T> {
  const client = getActiveBedrockClient();
  const primaryModel = getBedrockModelId();
  const fallbackModel = getBedrockFallbackModelId();
  const modelsToTry =
    primaryModel === fallbackModel
      ? [primaryModel]
      : [primaryModel, fallbackModel];

  let lastError: unknown = null;

  for (const modelId of modelsToTry) {
    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const rawText = await client.invokeJsonPrompt({
          modelId,
          systemPrompt,
          userPrompt,
          maxTokens,
        });

        const jsonSubstring = extractJsonFromText(rawText);
        let parsedJson: unknown;
        try {
          parsedJson = JSON.parse(jsonSubstring);
        } catch {
          throw AppError.badRequest(
            "The AI returned malformed JSON that could not be parsed."
          );
        }

        const validated = schema.safeParse(parsedJson);
        if (!validated.success) {
          throw AppError.badRequest(
            `The AI response did not match the required schema: ${
              validated.error.issues[0]?.message || "Invalid shape"
            }`
          );
        }

        return validated.data;
      } catch (err) {
        lastError = err;
        // If it's a throttling error and we have retries left on this model, back off
        if (isThrottlingError(err) && attempt < maxAttempts) {
          const delayMs = process.env.VITEST ? 5 : 150 * Math.pow(2, attempt);
          await sleep(delayMs);
          continue;
        }
        // Otherwise break out of retry loop and try fallback model (if not a schema/JSON validation failure from a test mock)
        break;
      }
    }
  }

  if (lastError instanceof AppError) {
    throw lastError;
  }
  throw AppError.internal(
    lastError instanceof Error
      ? lastError.message
      : "The AI generation service encountered a problem."
  );
}
