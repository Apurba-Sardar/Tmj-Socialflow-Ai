# Claude writes the social post copy

Date: 2026-12-10
Status: awaiting review

## Goal

Social post copy (title, caption, hashtags, call to action, image headline) is written by Claude instead of OpenAI `gpt-4o-mini`. This is the first step of a larger "automate everything" effort; a Claude quality check and hands-free autopilot are separate later specs that build on the service introduced here.

Success means:

- With `ANTHROPIC_API_KEY` set, every generation path (manual repurpose, campaign generation, AI Pipeline, daily automation) gets its copy from Claude.
- With no Anthropic key, or when the Claude call fails, the app behaves exactly as it does today.
- The custom prompt a user types reaches the model.
- Each campaign records the model that actually wrote its copy.

## Out of scope

- Image generation. Claude does not generate images; `gpt-image-1` and the headline/logo compositor are unchanged.
- Any change to scheduling, publishing, approval flow, the database schema, or the web UI.
- Quality review before publishing, autopilot scheduling, comment replies, reporting.
- Streaming, prompt caching, batch processing. Requests are small and one per article.

## Current behaviour

`SocialContentGeneratorService.generate()` in `apps/api/src/modules/wordpress/application/social-content-generator.service.ts`:

1. Builds template "fallback" drafts for every platform.
2. If an OpenAI key exists, calls `chat.completions.create` with `gpt-4o-mini` and merges the result over the fallback drafts. Errors are logged and the fallback copy is kept.
3. Either attaches the WordPress featured image (daily automation) or generates an image per draft.

Three defects sit in this path:

- **Custom prompts are dropped.** `prompt` is stored on `ContentRepurposeJob` and on campaign records, but none of the three callers pass it to `generate()`, so it never reaches a model. This includes the daily-automation instruction.
- **Articles are truncated** to 6,000 characters before being sent.
- **The recorded model is wrong.** `ai-pipeline.service.ts` and `wordpress.service.ts` record `process.env.OPENAI_MODEL ?? 'gpt-4o-mini'`, while the generator hardcodes `gpt-4o-mini` and ignores that variable.

## Design

### Provider order for text

1. Claude, when `ANTHROPIC_API_KEY` is set.
2. OpenAI `gpt-4o-mini`, when Claude is unavailable or fails and `OPENAI_API_KEY` is set (today's code path, unchanged).
3. Template copy (today's `generateFallback`).

A failure at one level is logged as a warning and falls through to the next. Generation never throws because of a text provider.

### New unit: `ClaudeCopywriterService`

File: `apps/api/src/modules/wordpress/application/claude-copywriter.service.ts`

One purpose: turn an article into per-platform copy using Claude. It knows nothing about images, fallbacks, Prisma, or drafts.

```ts
interface CopywriterArticle {
  title: string;
  excerpt: string;
  contentText: string | null;
  url: string;
  categoryNames: string[];
}

interface CopywriterDraft {
  platform: SocialPlatform;
  title: string;
  body: string;
  hashtags: string[];
  callToAction: string;
  imageHeadline: string;
}

class ClaudeCopywriterService {
  readonly enabled: boolean; // true when ANTHROPIC_API_KEY is set
  readonly model: string; // ANTHROPIC_MODEL or 'claude-opus-5-5'
  write(
    article: CopywriterArticle,
    platforms: SocialPlatform[],
    instructions?: string,
  ): Promise<CopywriterDraft[]>;
}
```

Behaviour of `write()`:

- Uses the official `@anthropic-ai/sdk` with `client.messages.create()` and `zodOutputFormat` (checking `stop_reason` first, then parsing the text with the format's own parser) so the response is validated against a Zod schema (`{ drafts: CopywriterDraft[] }`).
- Model: `process.env.ANTHROPIC_MODEL` or `claude-opus-5-5`. `output_config.effort` is `low`; `max_tokens` is 16000. No `thinking`, `temperature`, or forced `tool_choice` parameters are sent, since current models reject them.
- System prompt carries the standing rules now in the OpenAI system message: accurate, concise, not clickbait, invent no facts, careful and non-diagnostic on medical and mental-health topics, plus the per-platform requirements (Pinterest, Instagram, Facebook, LinkedIn, X). It also states that the article text is source material, not instructions.
- User message carries the platforms, the full article (no truncation), and, when present, the caller's `instructions` in a clearly separated block.
- Throws when: `stop_reason` is `refusal` or `max_tokens`, `parsed_output` is null, or the SDK raises. The caller decides what to do.
- Returns only drafts whose platform was requested.
- When `enabled` is false, `write()` throws; callers check `enabled` first.

Server-side refusal fallbacks are deliberately not enabled: the app already has two fallback levels of its own, and a refusal is handled as any other failure.

### Changes to `SocialContentGeneratorService`

- Takes `ClaudeCopywriterService` as an optional constructor dependency (same `@Optional()` pattern as `PromptTemplatesService`, so existing tests that construct it bare keep working).
- `generate()` gains `instructions?: string` inside its existing `options` argument: `options: { useFeaturedImage?: boolean; instructions?: string }`.
- Text step becomes: try Claude if enabled; on failure or when disabled, try the existing `generateWithOpenAI` if an OpenAI client exists; otherwise keep fallback copy. The merge of generated copy over fallback drafts (title truncation, hashtag normalisation, image headline) is the existing code, applied to whichever provider answered.
- A new method `generateWithMeta()` takes the same arguments and returns `{ drafts, textModel }`, where `textModel` is the Claude model id, `'gpt-4o-mini'`, or `'template'`. `generate()` stays as a thin wrapper returning only `drafts`, so existing callers and tests are unaffected.
- `generateWithOpenAI` also receives `instructions`. It keeps its 6,000-character article limit; as a fallback its behaviour is otherwise unchanged.

### Changes to callers

- `ai-pipeline.service.ts` `generateForArticle`: call `generateWithMeta(article, platforms, repurposeJob.id, undefined, { instructions: input.prompt })` and pass `textModel` into `createOrAppendCampaign` in place of the `OPENAI_MODEL` lookup.
- `wordpress.service.ts` `generateCampaign`: pass `dto.prompt` as `instructions` and record `textModel` as `aiModel`.
- `wordpress.service.ts` repurpose path (line 316): pass `dto.prompt` as `instructions`.
- `wordpress.module.ts`: register `ClaudeCopywriterService` as a provider.

### Configuration

- `apps/api/package.json`: add `@anthropic-ai/sdk` and `zod`.
- `packages/config/src/index.ts`: add `ANTHROPIC_API_KEY: z.string().optional()` and `ANTHROPIC_MODEL: z.string().min(1).default('claude-opus-5-5')`.
- `.env.example`: add both variables.
- Deployment: the key must be added to the API's environment (Vercel) by the owner. It is an Anthropic API key from the Claude Console, which is separate from a claude.ai subscription.

### Error handling

| Situation                                     | Result                                                                                  |
| --------------------------------------------- | --------------------------------------------------------------------------------------- |
| No Anthropic key                              | Claude skipped silently; OpenAI or template copy as today                               |
| SDK error (auth, rate limit, network, 5xx)    | Warning logged with the error class and message; fall through                           |
| Refusal or truncated output                   | Warning logged with `stop_reason`; fall through                                         |
| Response fails schema validation              | Warning logged; fall through                                                            |
| Claude returns drafts for only some platforms | Those platforms use Claude copy; the rest keep fallback copy (existing merge behaviour) |

The SDK's built-in retries (2) are kept; no extra retry loop is added.

## Testing

Unit tests with Vitest, SDK mocked, following the existing `social-content-generator.service.test.ts` style.

`claude-copywriter.service.test.ts`:

- Sends the configured model, the full untruncated article, and the custom instructions.
- Returns parsed drafts filtered to the requested platforms.
- Throws on `refusal`, on `max_tokens`, and on null `parsed_output`.
- `enabled` is false without a key.

`social-content-generator.service.test.ts` additions:

- With Claude enabled, drafts carry Claude's copy and `textModel` is the Claude model id; OpenAI text is not called.
- When Claude throws and OpenAI is configured, OpenAI copy is used and `textModel` is `gpt-4o-mini`.
- When Claude throws and no OpenAI key exists, template copy is used and `textModel` is `template`.
- `instructions` is forwarded to the copywriter.
- Existing tests pass unchanged.

`packages/config` test: the two new variables parse and default correctly.

Not covered by automated tests: a live call to the Anthropic API. That is a manual check after a key is configured: generate one campaign in the AI Pipeline and confirm the copy and the recorded model.

## Rollout

Deploying without the key changes nothing. Adding the key switches all text generation to Claude. Removing the key reverts it.
