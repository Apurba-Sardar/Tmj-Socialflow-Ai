import { BadRequestException } from '@nestjs/common';
import { SocialPlatform } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { WordPressConnectionRecord, WordPressRawPost } from '../domain/wordpress.types.js';
import type { WordPressRepository } from '../infrastructure/wordpress.repository.js';
import type { WordPressRestClient } from '../infrastructure/wordpress-rest.client.js';
import { SocialContentGeneratorService } from './social-content-generator.service.js';
import { WordPressService } from './wordpress.service.js';

const connection: WordPressConnectionRecord = {
  id: 'wp_1',
  siteUrl: 'https://example.com',
  username: 'editor',
  applicationPassword: 'app-password',
};

const rawPost: WordPressRawPost = {
  id: 10,
  slug: 'hello-world',
  status: 'publish',
  link: 'https://example.com/hello-world',
  date_gmt: '2026-07-01T10:00:00',
  modified_gmt: '2026-07-01T11:00:00',
  author: 4,
  featured_media: 9,
  categories: [3],
  title: { rendered: '<strong>Hello world</strong>' },
  excerpt: { rendered: '<p>Short excerpt</p>' },
  content: { rendered: '<p>Full article</p>' },
};

describe('WordPressService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('connects to WordPress and stores sanitized connection data', async () => {
    const repository = createRepositoryMock({
      saveConnection: vi.fn().mockResolvedValue(connection),
    });
    const client = createClientMock({
      validateConnection: vi.fn().mockResolvedValue(response({ ok: true })),
    });
    const service = new WordPressService(repository, client, new SocialContentGeneratorService());

    const result = await service.connect({
      siteUrl: 'https://example.com/',
      username: 'editor',
      applicationPassword: 'app- pass word',
    });

    expect(client.validateConnection).toHaveBeenCalledWith({
      siteUrl: 'https://example.com',
      username: 'editor',
      applicationPassword: 'app-password',
    });
    expect(repository.saveConnection).toHaveBeenCalledWith(
      expect.objectContaining({ siteUrl: 'https://example.com' }),
    );
    expect(result).toEqual({
      id: connection.id,
      siteUrl: connection.siteUrl,
      username: connection.username,
      connected: true,
    });
    expect(repository.logRequest).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
  });

  it('fetches paginated posts with author, image, category, and request logging', async () => {
    const repository = createRepositoryMock({
      findActiveConnection: vi.fn().mockResolvedValue(connection),
    });
    const client = createClientMock({
      fetchPosts: vi.fn().mockResolvedValue(
        response([rawPost], {
          'x-wp-total': '12',
          'x-wp-totalpages': '2',
        }),
      ),
      fetchAuthor: vi.fn().mockResolvedValue(
        response({
          id: 4,
          name: 'Editor',
          slug: 'editor',
          avatar_urls: { '96': 'https://example.com/avatar.png' },
        }),
      ),
      fetchFeaturedImage: vi.fn().mockResolvedValue(
        response({
          id: 9,
          source_url: 'https://example.com/image.jpg',
          alt_text: 'Image alt',
          media_type: 'image',
        }),
      ),
      fetchCategories: vi
        .fn()
        .mockResolvedValue(response([{ id: 3, name: 'News', slug: 'news', count: 5, parent: 0 }])),
    });
    const service = new WordPressService(repository, client, new SocialContentGeneratorService());

    const result = await service.getPosts({ page: 2, perPage: 6 });

    expect(client.fetchPosts).toHaveBeenCalledWith(connection, { page: 2, perPage: 6 });
    expect(result.pagination).toEqual({ page: 2, perPage: 6, total: 12, totalPages: 2 });
    expect(result.data[0]).toMatchObject({
      id: 10,
      title: 'Hello world',
      excerpt: 'Short excerpt',
      author: { name: 'Editor' },
      featuredImage: { sourceUrl: 'https://example.com/image.jpg' },
      categories: [{ name: 'News' }],
    });
    expect(repository.logRequest).toHaveBeenCalled();
  });

  it('requires a connected WordPress site before fetching posts', async () => {
    const service = new WordPressService(
      createRepositoryMock({ findActiveConnection: vi.fn().mockResolvedValue(null) }),
      createClientMock(),
      new SocialContentGeneratorService(),
    );

    await expect(service.getPosts({ page: 1, perPage: 10 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  const storedArticle = {
    id: 'article_1',
    title: 'How to find a calmer daily rhythm',
    excerpt: 'A practical reminder.',
    contentText: 'Full text.',
    url: 'https://example.com/calm',
    featuredImageUrl: 'https://example.com/image.jpg',
    categoryNames: ['Mindfulness'],
  };
  const generatedDraft = {
    articleId: 'article_1',
    repurposeJobId: 'job_1',
    platform: SocialPlatform.FACEBOOK,
    title: 'A calmer rhythm',
    body: 'Claude wrote this caption.',
    hashtags: ['#Mindfulness'],
    callToAction: 'Read more.',
    sourceUrl: 'https://example.com/calm',
  };

  it('passes the campaign prompt to the generator and records the model that wrote the copy', async () => {
    const repository = createRepositoryMock({
      findArticle: vi.fn().mockResolvedValue(storedArticle),
      createRepurposeJob: vi.fn().mockResolvedValue({ id: 'job_1' }),
      createDrafts: vi.fn().mockResolvedValue([{ id: 'draft_1', ...generatedDraft }]),
      createCampaign: vi.fn().mockResolvedValue({ id: 'campaign_1' }),
      markArticleRepurposed: vi.fn().mockResolvedValue(undefined),
    });
    const generator = {
      generateWithMeta: vi
        .fn()
        .mockResolvedValue({ drafts: [generatedDraft], textModel: 'claude-opus-5-5' }),
    } as unknown as SocialContentGeneratorService;
    const service = new WordPressService(repository, createClientMock(), generator);

    await service.generateCampaign(
      'article_1',
      { platforms: [SocialPlatform.FACEBOOK], prompt: 'Lead with a question.' },
      undefined,
      { useFeaturedImage: true },
    );

    expect(generator.generateWithMeta).toHaveBeenCalledWith(
      storedArticle,
      [SocialPlatform.FACEBOOK],
      'job_1',
      undefined,
      { useFeaturedImage: true, instructions: 'Lead with a question.' },
    );
    expect(repository.createCampaign).toHaveBeenCalledWith(
      expect.objectContaining({ aiModel: 'claude-opus-5-5', prompt: 'Lead with a question.' }),
    );
  });

  it('passes the repurpose prompt to the generator', async () => {
    const repository = createRepositoryMock({
      findArticle: vi.fn().mockResolvedValue(storedArticle),
      createRepurposeJob: vi.fn().mockResolvedValue({ id: 'job_1' }),
      createDrafts: vi.fn().mockResolvedValue([{ id: 'draft_1', ...generatedDraft }]),
      markArticleRepurposed: vi.fn().mockResolvedValue(undefined),
    });
    const generator = {
      generate: vi.fn().mockResolvedValue([generatedDraft]),
    } as unknown as SocialContentGeneratorService;
    const service = new WordPressService(repository, createClientMock(), generator);

    await service.repurposeArticle('article_1', {
      platforms: [SocialPlatform.FACEBOOK],
      prompt: 'Keep it short.',
    });

    expect(generator.generate).toHaveBeenCalledWith(
      storedArticle,
      [SocialPlatform.FACEBOOK],
      'job_1',
      undefined,
      { instructions: 'Keep it short.' },
    );
  });
});

function response<T>(data: T, headers: Record<string, string> = {}) {
  return {
    data,
    attempts: 1,
    statusCode: 200,
    headers: new Headers(headers),
  };
}

function createRepositoryMock(overrides: Partial<Record<keyof WordPressRepository, unknown>> = {}) {
  return {
    saveConnection: vi.fn(),
    findActiveConnection: vi.fn(),
    logRequest: vi.fn(),
    ...overrides,
  } as unknown as WordPressRepository;
}

function createClientMock(overrides: Partial<Record<keyof WordPressRestClient, unknown>> = {}) {
  return {
    validateConnection: vi.fn(),
    fetchPosts: vi.fn(),
    fetchPost: vi.fn(),
    fetchCategories: vi.fn(),
    fetchAuthor: vi.fn(),
    fetchFeaturedImage: vi.fn(),
    ...overrides,
  } as unknown as WordPressRestClient;
}
