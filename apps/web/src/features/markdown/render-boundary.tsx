import { Component, type ReactNode } from 'react';
import { Notice } from '../../components/notice.tsx';

type Props = { content: string; children: ReactNode };
type State = { hasFailed: boolean };

/** Một chỗ không hiển thị được chỉ làm mất phần xem trước, không làm trắng cả trình soạn. */
export class RenderBoundary extends Component<Props, State> {
  override state: State = { hasFailed: false };

  static getDerivedStateFromError(): State {
    return { hasFailed: true };
  }

  /** Nội dung đã được sửa thì thử hiển thị lại. */
  override componentDidUpdate(previous: Props): void {
    if (this.state.hasFailed && previous.content !== this.props.content)
      this.setState({ hasFailed: false });
  }

  override render(): ReactNode {
    if (!this.state.hasFailed) return this.props.children;
    return (
      <Notice tone="error">
        Part of this post can't be shown, usually because of too many nested marks. Your text is not
        affected.
      </Notice>
    );
  }
}
