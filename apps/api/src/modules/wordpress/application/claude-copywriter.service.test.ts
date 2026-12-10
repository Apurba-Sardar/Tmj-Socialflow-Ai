import { SocialPlatform } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ClaudeCopywriterService } from './claude-copywriter.service.js';

const parse = vi.fn();

vi.mock('@anthropic-ai/sdk', () => ({
  default: vi.fn().mockImplementation(() => ({ messages: { parse } })),
}));

const article = {
  title: 'How to find a calmer daily rhythm',
  excerpt: 'A practical reminder for busy parents.',
  contentText: 'x'.repeat(9000),
  url: 'https://example.com/calm',
  categoryNames: ['Mindfulness'],
};

const pinterestDraft = {
  platform: SocialPlatform.PINTEREST,
  title: 'A calmer daily rhythm',
  body: 'Small routines that make busy days feel lighter.',
  hashtags: ['#Mindfulness'],
  callToAction: 'Save this for later.',
  imageHeadline: 'Find a calmer rhythm',
};

function reply(drafts: unknown[], stopReason = 'end_turn') {
  return { stop_reason: stopReason, parsed_output: { drafts } };
}

function userText(): string {
  const request = parse.mock.calls[0]?.[0] as { messages: { content: string }[] };
  return request.messages[0]?.content ?? '';
}

describe('ClaudeCopywriterService', () => {
  beforeEach(() => {
    parse.mockReset();
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_MODEL;
  });

  it('is disabled and refuses to write without an API key', async () => {
    const service = new ClaudeCopywriterService();

    expect(service.enabled).toBe(false);
    await expect(service.write(article, [SocialPlatform.PINTEREST])).rejects.toThrow(
      'ANTHROPIC_API_KEY',
    );
    expect(parse).not.toHaveBeenCalled();
  });

  it('uses the default model and sends the full article', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-anthropic-key';
    parse.mockResolvedValue(reply([pinterestDraft]));

    const service = new ClaudeCopywriterService();
    const drafts = await service.write(article, [SocialPlatform.PINTEREST]);

    expect(service.enabled).toBe(true);
    expect(service.model).toBe('claude-opus-5-5');
    expect(drafts).toEqual([pinterestDraft]);

    const request = parse.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(request).toMatchObject({ model: 'claude-opus-5-5', max_tokens: 16000 });
    expect(request.output_config).toMatchObject({ effort: 'low' });
    expect(request).not.toHaveProperty('thinking');
    expect(request).not.toHaveProperty('temperature');
    expect(request).not.toHaveProperty('tool_choice');
    expect(userText()).toContain('x'.repeat(9000));
    expect(userText()).toContain('PINTEREST');
  });

  it('uses the model from ANTHROPIC_MODEL', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-anthropic-key';
    process.env.ANTHROPIC_MODEL = 'claude-haiku-5-5';
    parse.mockResolvedValue(reply([pinterestDraft]));

    const service = new ClaudeCopywriterService();
    await service.write(article, [SocialPlatform.PINTEREST]);

    expect(service.model).toBe('claude-haiku-5-5');
    expect(parse.mock.calls[0]?.[0]).toMatchObject({ model: 'claude-haiku-5-5' });
  });

  it('includes custom instructions in the user message', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-anthropic-key';
    parse.mockResolvedValue(reply([pinterestDraft]));

    await new ClaudeCopywriterService().write(
      article,
      [SocialPlatform.PINTEREST],
      'Lead with a question.',
    );

    expect(userText()).toContain('Lead with a question.');
    expect(userText()).toContain('<instructions>');
  });

  it('omits the instructions block when instructions are blank', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-anthropic-key';
    parse.mockResolvedValue(reply([pinterestDraft]));

    await new ClaudeCopywriterService().write(article, [SocialPlatform.PINTEREST], '   ');

    expect(userText()).not.toContain('<instructions>');
  });

  it('filters out platforms that were not requested', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-anthropic-key';
    parse.mockResolvedValue(
      reply([pinterestDraft, { ...pinterestDraft, platform: SocialPlatform.LINKEDIN }]),
    );

    const drafts = await new ClaudeCopywriterService().write(article, [SocialPlatform.PINTEREST]);

    expect(drafts.map((draft) => draft.platform)).toEqual([SocialPlatform.PINTEREST]);
  });

  it.each(['refusal', 'max_tokens'])('throws when Claude stops with %s', async (stopReason) => {
    process.env.ANTHROPIC_API_KEY = 'test-anthropic-key';
    parse.mockResolvedValue(reply([pinterestDraft], stopReason));

    await expect(
      new ClaudeCopywriterService().write(article, [SocialPlatform.PINTEREST]),
    ).rejects.toThrow(stopReason);
  });

  it('throws when the response does not match the schema', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-anthropic-key';
    parse.mockResolvedValue({ stop_reason: 'end_turn', parsed_output: null });

    await expect(
      new ClaudeCopywriterService().write(article, [SocialPlatform.PINTEREST]),
    ).rejects.toThrow('schema');
  });

  it('lets SDK errors propagate to the caller', async () => {
    process.env.ANTHROPIC_API_KEY = 'test-anthropic-key';
    parse.mockRejectedValue(new Error('rate limited'));

    await expect(
      new ClaudeCopywriterService().write(article, [SocialPlatform.PINTEREST]),
    ).rejects.toThrow('rate limited');
  });
});
