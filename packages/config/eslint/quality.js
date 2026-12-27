/**
 * Ngưỡng độ phức tạp, giải thích ở docs/CODE_RULES.md. Chỉ sửa số ở đây.
 * `warn`: hiện trong `pnpm quality`, cần xem lại. `block`: `pnpm lint` báo lỗi, phải tách trước khi xong task.
 */
const LIMITS = {
  fileLines: { warn: 200, block: 300 },
  functionLines: { warn: 40, block: 60 },
  componentLines: { warn: 100, block: 150 },
  complexity: { warn: 8, block: 12 },
  depth: { warn: 3, block: 4 },
  params: { warn: 3, block: 4 },
  constructorParams: { warn: 5, block: 7 },
  classMembers: { warn: 10, block: 15 },
};

const SOURCE = ['apps/*/src/**/*.{ts,tsx}', 'packages/*/src/**/*.{ts,tsx}'];
const COMPONENTS = ['apps/*/src/**/*.tsx'];
/** Mã chép từ shadcn và React Bits, giữ gần bản gốc để dễ cập nhật nên không đo. */
const VENDORED = ['apps/web/src/components/ui/**', 'apps/web/src/components/react-bits/**'];

const CONSTRUCTOR = "MethodDefinition[kind='constructor']";
const lines = (max) => ({ max, skipBlankLines: true, skipComments: true });

function rulesFor(level) {
  const severity = level === 'block' ? 'error' : 'warn';
  const limit = (name) => LIMITS[name][level];

  return {
    'max-lines': [severity, lines(limit('fileLines'))],
    'max-lines-per-function': [severity, lines(limit('functionLines'))],
    'max-classes-per-file': [severity, 1],
    'max-depth': [severity, limit('depth')],
    complexity: [severity, limit('complexity')],
    'no-restricted-syntax': [
      severity,
      {
        selector: `ClassBody[body.length>${limit('classMembers')}]`,
        message: `Class có hơn ${limit('classMembers')} thành viên, có thể đang giữ quá nhiều trách nhiệm.`,
      },
      {
        selector: `${CONSTRUCTOR} > FunctionExpression[params.length>${limit('constructorParams')}]`,
        message: `Class phụ thuộc hơn ${limit('constructorParams')} thành phần, có thể đang giữ quá nhiều trách nhiệm.`,
      },
      {
        selector: `:not(${CONSTRUCTOR}) > :function[params.length>${limit('params')}]`,
        message: `Hàm có hơn ${limit('params')} tham số, hãy gom thành một object.`,
      },
    ],
  };
}

function configsFor(level) {
  const severity = level === 'block' ? 'error' : 'warn';
  return [
    { files: SOURCE, ignores: VENDORED, rules: rulesFor(level) },
    {
      files: COMPONENTS,
      ignores: VENDORED,
      rules: { 'max-lines-per-function': [severity, lines(LIMITS.componentLines[level])] },
    },
  ];
}

/** Dùng trong `pnpm lint`. */
export const qualityGate = configsFor('block');
/** Dùng trong `pnpm quality`. */
export const qualityWarnings = configsFor('warn');
