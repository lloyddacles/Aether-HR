'use client';

type Props = {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
};

export function ErrorPanel({ title = 'Something went wrong', message, onRetry, retryLabel = 'Try again' }: Props) {
  return (
    <div className="error-panel" role="alert">
      <strong className="error-panel-title">{title}</strong>
      <p className="error-panel-msg">{message}</p>
      {onRetry ? (
        <button type="button" className="btn btn-ghost" onClick={onRetry}>
          {retryLabel}
        </button>
      ) : null}
    </div>
  );
}
