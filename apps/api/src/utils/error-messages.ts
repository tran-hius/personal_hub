import type { ErrorCode } from '@personal-hub/shared';

/** Câu hiện cho người dùng. Web xử lý theo `code`, nên đổi câu chữ ở đây không ảnh hưởng gì khác. */
export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  VALIDATION_FAILED: "The submitted data isn't valid.",
  UNAUTHENTICATED: 'You need to sign in again.',
  INVALID_CREDENTIALS: 'Wrong username or password.',
  PASSWORD_INCORRECT: 'Wrong password.',
  TWO_FACTOR_REQUIRED: 'Enter your sign-in code.',
  TWO_FACTOR_INCORRECT:
    'That code is wrong or was already used. Wait for a new one, then try again.',
  TWO_FACTOR_ALREADY_ON: 'Two-step sign-in is already on.',
  TERM_TAKEN: 'Another entry already uses this word or spelling.',
  GLOSSARY_FULL: 'The glossary is full. Delete an entry you no longer need first.',
  IDEA_LIMIT_REACHED: 'The idea box is full. Turn some ideas into drafts, or delete a few.',
  EMAIL_NOT_CONFIGURED: "Email isn't set up on the server yet.",
  TWO_FACTOR_NOT_ON: 'Two-step sign-in is off.',
  ORIGIN_NOT_ALLOWED: "This request didn't come from this site.",
  NOT_FOUND: "This content wasn't found.",
  VERSION_CONFLICT: 'This was edited somewhere else.',
  ARTICLE_IN_TRASH: 'The post is in the trash. Restore it first.',
  ARTICLE_NOT_IN_TRASH: 'The post is no longer in the trash.',
  ARTICLE_ALREADY_PUBLISHED: 'This post is already published.',
  ARTICLE_NOT_PUBLISHED: 'Only published posts can be pinned.',
  SLUG_TAKEN: 'Another post already uses this slug.',
  SLUG_LOCKED: "The slug of a published post can't be changed.",
  TOPIC_NAME_TAKEN: 'A topic with this name already exists.',
  SERIES_NAME_TAKEN: 'A series with this name already exists.',
  TOPIC_LIST_CHANGED: 'The topic list just changed. Reload, then reorder.',
  MEDIA_NOT_READY: "The image isn't ready to use yet.",
  PAYLOAD_TOO_LARGE: 'The submitted data is too large.',
  ARTICLE_NOT_PUBLISHABLE: "The post isn't ready to publish.",
  TOO_MANY_ATTEMPTS: 'Too many wrong attempts. Wait, then try again.',
  RATE_LIMITED: "You're going too fast. Wait a moment, then try again.",
  INTERNAL_ERROR: 'The server ran into an error. Please try again later.',
  UPSTREAM_FAILED: "An external service didn't respond. Please try again later.",
  ASSISTANT_KEY_REJECTED: 'The AI service rejected this key. Check that you copied all of it.',
  ASSISTANT_KEY_MISPLACED:
    'This key belongs to the other AI service. Choose that service above, then paste it there.',
  SKILL_NAME_TAKEN: 'A skill with this name already exists.',
  SKILL_LIMIT_REACHED:
    'This is more skills than the writer can hold. Remove a skill or a plugin first.',
  ASSISTANT_NOT_CONFIGURED: "The writer isn't set up yet. Add a key on the AI writer page.",
};
