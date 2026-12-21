import { useMemo, useState } from 'react';
import type { Book, Category, CurrencyCode } from '../lib/types';
import { BookCard } from './BookCard';

type SortMode = 'order' | 'title' | 'price-asc' | 'price-desc';

interface CollectionSectionProps {
  books: Book[];
  categories: Category[];
  currency: CurrencyCode;
  selectedFilter: string;
  query: string;
  onSelectFilter: (filterId: string) => void;
  onResetFilters: () => void;
  onSelectBook: (book: Book) => void;
}

export function CollectionSection({
  books,
  categories,
  currency,
  selectedFilter,
  query,
  onSelectFilter,
  onResetFilters,
  onSelectBook,
}: CollectionSectionProps) {
  const [sortMode, setSortMode] = useState<SortMode>('order');

  const categoriesById = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const hasFeatured = useMemo(() => books.some((b) => b.featured), [books]);

  const effectiveFilter =
    selectedFilter === 'all' ||
    (selectedFilter === 'featured' && hasFeatured) ||
    categoriesById.has(selectedFilter)
      ? selectedFilter
      : 'all';

  const visibleBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = books.filter((book) => {
      if (effectiveFilter === 'featured' && !book.featured) return false;
      if (
        effectiveFilter !== 'all' &&
        effectiveFilter !== 'featured' &&
        book.categoryId !== effectiveFilter
      ) {
        return false;
      }
      if (!q) return true;
      const catName = categoriesById.get(book.categoryId)?.name ?? '';
      return (
        book.title.toLowerCase().includes(q) ||
        book.subtitle.toLowerCase().includes(q) ||
        book.description.toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q)
      );
    });

    const sorted = [...filtered];
    switch (sortMode) {
      case 'title':
        sorted.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'order':
      default:
        sorted.sort((a, b) => a.displayOrder - b.displayOrder);
        break;
    }
    return sorted;
  }, [books, categoriesById, effectiveFilter, query, sortMode]);

  return (
    <section
      id="collection"
      className="collection-section"
      aria-label="Explore the Collection"
    >
      <div className="container">
        <div className="collection-head">
          <div>
            <h2 className="collection-title">Explore the Collection</h2>
            <p className="collection-sub">Little discoveries, endless possibilities.</p>
          </div>
          <span style={{ fontSize: '0.82rem', color: 'var(--ink-faint)' }}>
            {visibleBooks.length} {visibleBooks.length === 1 ? 'edition' : 'editions'}
          </span>
        </div>

        <div className="filter-bar">
          <div
            className="pill-strip"
            role="tablist"
            aria-label="Filter by category"
          >
            <button
              type="button"
              role="tab"
              aria-selected={effectiveFilter === 'all'}
              className={`pill ${effectiveFilter === 'all' ? 'active' : ''}`}
              onClick={() => onSelectFilter('all')}
            >
              All
            </button>

            {hasFeatured && (
              <button
                type="button"
                role="tab"
                aria-selected={effectiveFilter === 'featured'}
                className={`pill ${effectiveFilter === 'featured' ? 'active' : ''}`}
                onClick={() => onSelectFilter('featured')}
              >
                <span className="pill-featured-dot" aria-hidden="true" />
                <span>Featured</span>
              </button>
            )}

            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={effectiveFilter === cat.id}
                className={`pill ${effectiveFilter === cat.id ? 'active' : ''}`}
                onClick={() => onSelectFilter(cat.id)}
              >
                <span
                  className="pill-cat-dot"
                  style={{ backgroundColor: cat.accentColor }}
                  aria-hidden="true"
                />
                <span>{cat.name}</span>
              </button>
            ))}
          </div>

          <label htmlFor="collection-sort" className="sr-only">
            Sort editions
          </label>
          <select
            id="collection-sort"
            className="sort-select"
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
          >
            <option value="order">Featured order</option>
            <option value="title">Title A–Z</option>
            <option value="price-asc">Price: Low</option>
            <option value="price-desc">Price: High</option>
          </select>
        </div>

        {visibleBooks.length > 0 ? (
          <div className="books-grid">
            {visibleBooks.map((book, idx) => (
              <BookCard
                key={book.id}
                book={book}
                category={categoriesById.get(book.categoryId)}
                currency={currency}
                eager={idx < 4}
                index={idx}
                onSelect={onSelectBook}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>Nothing matches that</h3>
            <p>Try a different keyword or switch back to all editions.</p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onResetFilters}
            >
              Show all
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
