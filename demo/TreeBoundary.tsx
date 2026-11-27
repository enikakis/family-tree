import { Component, type ReactNode } from "react";

type Props = { onError: (error: unknown) => void; children: ReactNode };

/**
 * Catches a render error below it (a visitor's file the tree cannot draw), tells `onError` once and
 * draws nothing. Key it by what it draws, so it starts afresh when that changes.
 */
export class TreeBoundary extends Component<Props, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown): void {
    this.props.onError(error);
  }

  override render(): ReactNode {
    return this.state.failed ? null : this.props.children;
  }
}
