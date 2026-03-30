import React from 'react';

import logger from '../../utils/logger';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    logger.error('REACT_ERROR_BOUNDARY', {
      message: error?.message,
      stack: error?.stack,
      componentStack: errorInfo?.componentStack,
    });
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    const { hasError, error } = this.state;
    if (hasError) {
      return (
        <div className="error-boundary-shell">
          <div className="error-boundary-card">
            <h2 style={{ margin: '0 0 8px', fontSize: 18, color: '#111827' }}>Something went wrong</h2>
            <p style={{ margin: '0 0 16px', fontSize: 14, color: '#6b7280', lineHeight: 1.5 }}>
              The app hit an unexpected error. You can try again or refresh the page.
            </p>
            {error && process.env.NODE_ENV !== 'production' ? (
              <pre
                style={{
                  fontSize: 12,
                  color: '#991b1b',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  marginBottom: 16,
                  padding: 12,
                  background: '#fef2f2',
                  borderRadius: 4,
                }}
              >
                {String(error.message || error)}
              </pre>
            ) : null}
            <button
              type="button"
              onClick={this.handleRetry}
              style={{
                padding: '8px 16px',
                fontSize: 14,
                fontWeight: 600,
                color: '#fff',
                background: '#2C1308',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
              }}
            >
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
