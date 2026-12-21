import { useEffect } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import type { Book, Category, CurrencyCode } from '../lib/types';
import { formatPrice, isValidCheckoutUrl } from '../lib/format';
import { BookCover } from './BookCover';

interface BookDetailModalProps {
  book: Book | null;
  category?: Category;
  currency: CurrencyCode;
  onClose: () => void;
}

export function BookDetailModal({
  book,
  category,
  currency,
  onClose,
}: BookDetailModalProps) {
  useEffect(() => {
    if (!book) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [book, onClose]);

  if (!book) return null;

  const canCheckout = isValidCheckoutUrl(book.superProfileUrl);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-book-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Close"
        >
          <X size={17} strokeWidth={2} />
        </button>

        <div className="detail-grid">
          <div className="detail-cover-col">
            <BookCover
              src={book.coverImage}
              thumbSrc={book.coverThumb}
              title={book.title}
              coverColor={book.coverColor}
              eager={true}
              sizes="(max-width: 820px) 195px, 260px"
            />
          </div>

          <div className="detail-info-col">
            <span className="detail-kicker">
              {category ? category.name : 'Digital Edition'}
            </span>

            <h2 id="detail-book-title" className="detail-title">
              {book.title}
            </h2>
            {book.subtitle && <p className="detail-subtitle">{book.subtitle}</p>}

            <p className="detail-description">
              {book.description ||
                'A thoughtfully made digital edition from Notestalgia, ready to download instantly.'}
            </p>

            <div className="detail-buy-row">
              <div>
                <span className="detail-price">
                  {formatPrice(book.price, currency)}
                </span>
                <span className="detail-price-note">Instant PDF via SuperProfile</span>
              </div>

              {canCheckout ? (
                <a
                  href={book.superProfileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-accent"
                >
                  <span>Buy now</span>
                  <ArrowUpRight size={16} strokeWidth={2} />
                </a>
              ) : (
                <button type="button" className="btn btn-secondary" disabled>
                  Unavailable
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
