import { Component, ReactNode, Suspense } from 'react';

/** A page whose code is fetched when it is opened. If that fails (offline, or an old tab after an update) it says so, instead of an empty screen. */
export class Late extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <main id="main" tabIndex={-1}><div className="fin" role="alert"><p>This page did not load. Check your connection.</p><button type="button" className="btn btn-solid" onClick={() => location.reload()}>Load again</button></div></main>;
    return <Suspense fallback={<main id="main" tabIndex={-1} />}>{this.props.children}</Suspense>;
  }
}
