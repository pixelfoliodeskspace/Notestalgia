import { useEffect, useState } from 'react';
import { ArrowLeft, Search, X } from 'lucide-react';

interface HeaderProps {
  mode: 'store' | 'admin';
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenStore: () => void;
}

export function Header({
  mode,
  searchQuery,
  onSearchChange,
  onOpenStore,
}: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`nav-shell ${scrolled ? 'scrolled' : ''}`}>
      <div className="container nav-inner">
        <button
          type="button"
          className="wordmark"
          onClick={onOpenStore}
          aria-label="Notestalgia home"
        >
          notestalgia<span className="wordmark-dot">.</span>
        </button>

        {mode === 'store' ? (
          <div className="nav-search">
            <Search size={15} className="nav-search-icon" aria-hidden="true" />
            <input
              type="search"
              className="nav-search-input"
              placeholder="Search books, journals, printables…"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Search collection"
            />
            {searchQuery && (
              <button
                type="button"
                className="nav-search-clear"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>
        ) : (
          <button type="button" className="nav-back-btn" onClick={onOpenStore}>
            <ArrowLeft size={14} strokeWidth={1.8} />
            <span>Storefront</span>
          </button>
        )}
      </div>
    </header>
  );
}
