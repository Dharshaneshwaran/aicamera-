"use client";

import { Component, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { hasError: boolean };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background px-6 text-center">
          <div className="max-w-md rounded-3xl border border-border bg-card/80 p-8 shadow-2xl shadow-black/20 backdrop-blur">
            <p className="text-sm font-medium uppercase tracking-[0.3em] text-blue-400">Safeguard</p>
            <h2 className="mt-4 text-2xl font-semibold text-foreground">Something interrupted the dashboard</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              We caught the error boundary so the rest of the experience can recover cleanly.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}


