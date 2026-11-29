import { Component, type ReactNode } from 'react';

/** A failed page download should offer recovery instead of leaving a blank screen. */
export default class PageErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return (
      <div className="page page-narrow"><div className="card status-page" role="alert">
        <h1>Unable to open this page</h1>
        <p>Check your connection, then reload to try again.</p>
        <button className="btn" onClick={() => window.location.reload()}>Reload page</button>
      </div></div>
    );
    return this.props.children;
  }
}
