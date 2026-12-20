import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-light-surface text-near-black flex items-center justify-center p-gutter-lg">
          <div className="max-w-lg border border-near-black bg-ivory-elevated p-gutter-xl">
            <span className="font-label text-label-sm uppercase text-deep-burgundy">
              Interface Notice
            </span>
            <h1 className="font-headline text-headline-lg mt-1 mb-gutter-sm">
              Something went wrong
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant mb-gutter-lg">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-gutter-lg py-2.5 bg-deep-burgundy text-warm-ivory font-label text-label-lg uppercase cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
