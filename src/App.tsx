import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import type { Book, CatalogData, Category } from './lib/types';
import { loadCatalog, resetCatalog, saveCatalog } from './lib/storage';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { CollectionSection } from './components/CollectionSection';
import { Footer } from './components/Footer';
import { BookDetailModal } from './components/BookDetailModal';

// Lazy-load the Admin Studio so regular shoppers never download its code.
const AdminStudio = lazy(() =>
  import('./components/AdminStudio').then((mod) => ({ default: mod.AdminStudio }))
);

interface ToastState {
  message: string;
  isError?: boolean;
}

export function App() {
  const [catalog, setCatalog] = useState<CatalogData>(() => loadCatalog());
  const [mode, setMode] = useState<'store' | 'admin'>(() =>
    window.location.hash === '#admin' ? 'admin' : 'store'
  );
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      setMode(window.location.hash === '#admin' ? 'admin' : 'store');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const showToast = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleUpdateCatalog = useCallback(
    (next: CatalogData, toastMessage?: string) => {
      setCatalog(next);
      const res = saveCatalog(next);
      if (!res.ok) {
        showToast(res.error ?? 'Could not save changes.', true);
      } else if (toastMessage) {
        showToast(toastMessage);
      }
    },
    [showToast]
  );

  const handleResetCatalog = useCallback(() => {
    const seed = resetCatalog();
    setCatalog(seed);
    showToast('Restored the sample Notestalgia catalogue.');
  }, [showToast]);

  const openStore = useCallback(() => {
    setMode('store');
    if (window.location.hash === '#admin') {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openAdmin = useCallback(() => {
    setSelectedBook(null);
    setMode('admin');
    window.location.hash = 'admin';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleResetFilters = useCallback(() => {
    setSelectedFilter('all');
    setSearchQuery('');
  }, []);

  const sortedCategories = useMemo(
    () => [...catalog.categories].sort((a, b) => a.displayOrder - b.displayOrder),
    [catalog.categories]
  );

  const categoriesById = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of sortedCategories) map.set(c.id, c);
    return map;
  }, [sortedCategories]);

  const publishedBooks = useMemo(
    () =>
      catalog.books
        .filter((b) => b.status === 'published')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [catalog.books]
  );

  const floatingBooks = useMemo(() => {
    const featured = publishedBooks.filter((b) => b.featured);
    return featured.length >= 4 ? featured.slice(0, 4) : publishedBooks.slice(0, 4);
  }, [publishedBooks]);

  return (
    <div className="app-root">
      <Header
        mode={mode}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenStore={openStore}
      />

      {mode === 'store' ? (
        <main>
          <Hero floatingBooks={floatingBooks} onSelectBook={setSelectedBook} />
          <CollectionSection
            books={publishedBooks}
            categories={sortedCategories}
            currency={catalog.settings.currency}
            selectedFilter={selectedFilter}
            query={searchQuery}
            onSelectFilter={setSelectedFilter}
            onResetFilters={handleResetFilters}
            onSelectBook={setSelectedBook}
          />
        </main>
      ) : (
        <Suspense fallback={<div className="admin-loading">Loading Studio…</div>}>
          <AdminStudio
            catalog={catalog}
            onUpdateCatalog={handleUpdateCatalog}
            onResetCatalog={handleResetCatalog}
            onShowToast={showToast}
          />
        </Suspense>
      )}

      <Footer onOpenAdmin={openAdmin} />

      <BookDetailModal
        book={selectedBook}
        category={selectedBook ? categoriesById.get(selectedBook.categoryId) : undefined}
        currency={catalog.settings.currency}
        onClose={() => setSelectedBook(null)}
      />

      {toast && (
        <div
          className={`toast ${toast.isError ? 'error' : ''}`}
          role="status"
          aria-live="polite"
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default App;
