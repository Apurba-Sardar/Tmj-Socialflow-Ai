import { describe, expect, it } from 'vitest';

import { loadEnvironment } from './index.js';

describe('loadEnvironment', () => {
  it('validates and normalizes environment values', () => {
    const environment = loadEnvironment({
      DATABASE_URL: 'postgresql://socialflow:socialflow@localhost:5432/socialflow_ai',
      REDIS_URL: 'redis://localhost:6379',
      API_PORT: '4000',
      REDIS_PORT: '6379',
      JWT_ACCESS_SECRET: 'a'.repeat(32),
      JWT_REFRESH_SECRET: 'b'.repeat(32),
      JWT_EMAIL_VERIFICATION_SECRET: 'c'.repeat(32),
      JWT_PASSWORD_RESET_SECRET: 'd'.repeat(32),
      PINTEREST_TOKEN_ENCRYPTION_KEY: 'e'.repeat(32),
    });

    expect(environment.API_PORT).toBe(4000);
    expect(environment.REDIS_PORT).toBe(6379);
    expect(environment.NODE_ENV).toBe('development');
  });

  const required = {
    DATABASE_URL: 'postgresql://socialflow:socialflow@localhost:5432/socialflow_ai',
    JWT_ACCESS_SECRET: 'a'.repeat(32),
    JWT_REFRESH_SECRET: 'b'.repeat(32),
    JWT_EMAIL_VERIFICATION_SECRET: 'c'.repeat(32),
    JWT_PASSWORD_RESET_SECRET: 'd'.repeat(32),
    PINTEREST_TOKEN_ENCRYPTION_KEY: 'e'.repeat(32),
  };

  it('defaults the Anthropic model and leaves the key optional', () => {
    const environment = loadEnvironment(required);

    expect(environment.ANTHROPIC_API_KEY).toBeUndefined();
    expect(environment.ANTHROPIC_MODEL).toBe('claude-opus-5-5');
  });

  it('reads Anthropic settings from the environment', () => {
    const environment = loadEnvironment({
      ...required,
      ANTHROPIC_API_KEY: 'test-anthropic-key',
      ANTHROPIC_MODEL: 'claude-haiku-5-5',
    });

    expect(environment.ANTHROPIC_API_KEY).toBe('test-anthropic-key');
    expect(environment.ANTHROPIC_MODEL).toBe('claude-haiku-5-5');
  });
});
