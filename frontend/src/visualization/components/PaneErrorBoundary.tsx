/**
 * Per-pane React error boundary with Reload and Switch-to-Raw recovery (C2-E).
 */

import { Component, type ReactNode } from "react";

interface Props {
  readonly paneId: string;
  readonly onSwitchToRaw: () => void;
  readonly children: ReactNode;
}

interface State {
  readonly error: Error | null;
}

export class PaneErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  private handleReload = () => {
    this.setState({ error: null });
  };

  private handleSwitchToRaw = () => {
    this.setState({ error: null });
    this.props.onSwitchToRaw();
  };

  override render() {
    if (this.state.error) {
      return (
        <div
          className="viz-pane-fallback"
          role="alert"
          data-testid={`pane-error-${this.props.paneId}`}
        >
          <p className="viz-error-banner">
            Pane error isolated: {this.state.error.message}
          </p>
          <div className="viz-inline-actions">
            <button type="button" onClick={this.handleReload}>
              Reload Pane
            </button>
            <button type="button" onClick={this.handleSwitchToRaw}>
              Switch to None (Raw)
            </button>
          </div>
        </div>
      );
    }
    return <>{this.props.children}</>;
  }
}
