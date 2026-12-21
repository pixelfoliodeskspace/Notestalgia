import type { CSSProperties } from 'react';
import type { Book, Category, CurrencyCode } from '../lib/types';
import { formatPrice } from '../lib/format';
import { BookCover } from './BookCover';

interface BookCardProps {
  book: Book;
  category?: Category;
  currency: CurrencyCode;
  eager?: boolean;
  index?: number;
  onSelect: (book: Book) => void;
}

export function BookCard({
  book,
  category,
  currency,
  eager = false,
  index = 0,
  onSelect,
}: BookCardProps) {
  const cardStyle = {
    '--card-delay': `${Math.min(index, 11) * 45}ms`,
  } as CSSProperties;

  return (
    <button
      type="button"
      className="book-card card-enter"
      style={cardStyle}
      onClick={() => onSelect(book)}
      aria-label={`Preview ${book.title}`}
    >
      <BookCover
        src={book.coverImage}
        thumbSrc={book.coverThumb}
        title={book.title}
        coverColor={book.coverColor}
        eager={eager}
        sizes="(max-width: 640px) 45vw, (max-width: 1024px) 28vw, 240px"
      />
      <div className="book-card-info">
        <h3 className="book-card-title">{book.title}</h3>
        <p className="book-card-meta">
          <span className="book-card-cat">
            {category ? category.name : 'Digital Edition'}
          </span>
          <span className="book-card-price">
            {formatPrice(book.price, currency)}
          </span>
        </p>
      </div>
    </button>
  );
}
