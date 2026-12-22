interface FooterProps {
  onOpenAdmin?: () => void;
}

export function Footer({ onOpenAdmin }: FooterProps) {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <p className="footer-brand">
            notestalgia<span className="wordmark-dot">.</span>
          </p>
          <p className="footer-tagline">A little world of books &amp; ideas.</p>
        </div>

        <div className="footer-right">
          <span>© 2026 Notestalgia. All rights reserved.</span>
          {onOpenAdmin && (
            <button type="button" className="footer-link-btn" onClick={onOpenAdmin}>
              Studio
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
