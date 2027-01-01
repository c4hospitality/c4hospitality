import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('Application boundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8F7F2] px-6 text-[#252A27]">
          <div className="max-w-md border border-[#E5E2D9] bg-white p-8">
            <h1 className="font-serif-display text-3xl text-[#173D32]">Something went wrong</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#5A625D]">
              We could not complete your request right now. Please refresh the page or return to the homepage.
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="mt-6 bg-[#173D32] px-5 py-2.5 text-sm font-medium text-[#F8F7F2] transition-colors hover:bg-[#102A23]"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
