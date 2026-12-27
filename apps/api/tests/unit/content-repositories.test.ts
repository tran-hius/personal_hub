import { describe } from 'vitest';
import { describeAssistantConfig } from '../contracts/assistant-config.contract.ts';
import { describeContent } from '../contracts/content.contract.ts';
import { describeInsights } from '../contracts/insights.contract.ts';
import { createInMemoryRepositories } from '../support/in-memory-repositories.ts';

let repositories = createInMemoryRepositories();

describe('nội dung', () => {
  describeContent(
    () => repositories,
    () => {
      repositories = createInMemoryRepositories();
      return Promise.resolve();
    },
  );
});
describe('thiết lập của trợ lý', () => {
  describeAssistantConfig(
    () => repositories.assistantConfig,
    () => {
      repositories = createInMemoryRepositories();
      return Promise.resolve();
    },
  );
});
describe('lịch sử, lượt xem, kho ảnh, nhật ký', () => {
  describeInsights(
    () => repositories,
    () => {
      repositories = createInMemoryRepositories();
      return Promise.resolve();
    },
  );
});
