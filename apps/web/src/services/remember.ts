/**
 * Giữ kết quả theo chính đối tượng đầu vào. Lúc tạo trang, mỗi trang được dựng hai lần từ cùng một bản nội dung,
 * còn lúc phát triển thì mỗi lần đọc API là một bản mới, nên không bao giờ thấy kết quả cũ.
 */
export function rememberByInput<Input extends object, Output>(
  compute: (input: Input) => Output,
): (input: Input) => Output {
  const results = new WeakMap<Input, { output: Output }>();
  return (input) => {
    const saved = results.get(input) ?? { output: compute(input) };
    results.set(input, saved);
    return saved.output;
  };
}
