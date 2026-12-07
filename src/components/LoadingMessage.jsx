import './LoadingMessage.css';

export default function LoadingMessage({ children }) {
    return (
        <span className="loading-message" role="status">
            <span className="loading-message-spinner" aria-hidden="true" />
            <span>{children}</span>
        </span>
    );
}
