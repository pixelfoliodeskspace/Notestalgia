import { ArrowDown } from 'lucide-react';
import type { Book } from '../lib/types';

interface HeroProps {
  floatingBooks: Book[];
  onSelectBook: (book: Book) => void;
}

export function Hero({ floatingBooks, onSelectBook }: HeroProps) {
  const scrollToCollection = () => {
    document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
  };

  const floatItems = floatingBooks.slice(0, 4);

  return (
    <section className="hero" aria-label="Introduction">
      {/* GPU-accelerated ambient color mesh orbs */}
      <div className="hero-aurora" aria-hidden="true">
        <span className="aurora-orb orb-rose" />
        <span className="aurora-orb orb-peach" />
        <span className="aurora-orb orb-lavender" />
        <span className="aurora-orb orb-sky" />
      </div>

      {/* Subtle floating miniature book covers (reuses cached 400w WebPs) */}
      <div className="hero-floats" aria-hidden="false">
        {floatItems.map((book, idx) => (
          <button
            key={book.id}
            type="button"
            className={`hero-float float-${idx + 1}`}
            onClick={() => onSelectBook(book)}
            aria-label={`Preview ${book.title}`}
            style={{ backgroundColor: book.coverColor }}
          >
            <img
              src={book.coverThumb ?? book.coverImage}
              alt=""
              width={110}
              height={147}
              loading="eager"
              decoding="async"
            />
          </button>
        ))}
      </div>

      <div className="container hero-inner">
        <h1 className="hero-title hero-brand-display">
          <span className="hero-line line-1">Notestalgia</span>
        </h1>

        <p className="hero-tagline">
          <span className="hero-line line-2">Where every page</span>
          <span className="hero-line line-3 hero-gradient-text">
            Keeps a memory
          </span>
        </p>

        <button
          type="button"
          className="hero-cta"
          onClick={scrollToCollection}
        >
          <span>Explore the Collection</span>
          <ArrowDown size={15} strokeWidth={2} className="hero-cta-arrow" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
