import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Download,
  FolderKanban,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  Book,
  CatalogData,
  Category,
  CurrencyCode,
  PublicationStatus,
} from '../lib/types';
import { EDITORIAL_SWATCHES, createId, formatPrice, slugify } from '../lib/format';
import { exportCatalogFile, sanitizeCatalog } from '../lib/storage';
import { compressCoverImage, formatBytes } from '../lib/imageUtils';
import { BookCover } from './BookCover';

type AdminTab = 'books' | 'categories' | 'settings';

interface AdminStudioProps {
  catalog: CatalogData;
  onUpdateCatalog: (next: CatalogData, toastMessage?: string) => void;
  onResetCatalog: () => void;
  onShowToast: (message: string, isError?: boolean) => void;
}

interface BookDraft {
  id: string | null;
  title: string;
  subtitle: string;
  description: string;
  coverImage: string;
  coverThumb: string;
  coverColor: string;
  categoryId: string;
  price: string;
  superProfileUrl: string;
  featured: boolean;
  status: PublicationStatus;
  displayOrder: string;
}

interface CategoryDraft {
  id: string | null;
  name: string;
  description: string;
  accentColor: string;
  displayOrder: string;
}

export function AdminStudio({
  catalog,
  onUpdateCatalog,
  onResetCatalog,
  onShowToast,
}: AdminStudioProps) {
  const [tab, setTab] = useState<AdminTab>('books');
  const [bookSearch, setBookSearch] = useState('');
  const [filterCatId, setFilterCatId] = useState('all');

  const [bookModal, setBookModal] = useState<BookDraft | null>(null);
  const [compressionNote, setCompressionNote] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);

  const [categoryModal, setCategoryModal] = useState<CategoryDraft | null>(null);
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<Category | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState<string>('');
  const [deleteBookTarget, setDeleteBookTarget] = useState<Book | null>(null);

  const importInputRef = useRef<HTMLInputElement>(null);

  const categoriesSorted = useMemo(
    () => [...catalog.categories].sort((a, b) => a.displayOrder - b.displayOrder),
    [catalog.categories]
  );

  const categoriesById = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of categoriesSorted) map.set(c.id, c);
    return map;
  }, [categoriesSorted]);

  const booksSorted = useMemo(
    () => [...catalog.books].sort((a, b) => a.displayOrder - b.displayOrder),
    [catalog.books]
  );

  const filteredBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    return booksSorted.filter((book) => {
      if (filterCatId !== 'all' && book.categoryId !== filterCatId) return false;
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.subtitle.toLowerCase().includes(q)
      );
    });
  }, [booksSorted, bookSearch, filterCatId]);

  const bookCountByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of catalog.books) {
      map.set(b.categoryId, (map.get(b.categoryId) ?? 0) + 1);
    }
    return map;
  }, [catalog.books]);

  const publishedCount = catalog.books.filter((b) => b.status === 'published').length;
  const featuredCount = catalog.books.filter((b) => b.featured).length;

  /* ---------- Book Actions ---------- */
  const openNewBook = () => {
    const nextOrder = booksSorted.length > 0
      ? Math.max(...booksSorted.map((b) => b.displayOrder)) + 1
      : 1;
    setCompressionNote(null);
    setBookModal({
      id: null,
      title: '',
      subtitle: '',
      description: '',
      coverImage: '',
      coverThumb: '',
      coverColor: '#F3EDE2',
      categoryId: categoriesSorted[0]?.id ?? '',
      price: '199',
      superProfileUrl: '',
      featured: false,
      status: 'published',
      displayOrder: String(nextOrder),
    });
  };

  const openEditBook = (book: Book) => {
    setCompressionNote(null);
    setBookModal({
      id: book.id,
      title: book.title,
      subtitle: book.subtitle,
      description: book.description,
      coverImage: book.coverImage,
      coverThumb: book.coverThumb ?? '',
      coverColor: book.coverColor || '#F3EDE2',
      categoryId: book.categoryId,
      price: String(book.price),
      superProfileUrl: book.superProfileUrl,
      featured: book.featured,
      status: book.status,
      displayOrder: String(book.displayOrder),
    });
  };

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !bookModal) return;
    setCompressing(true);
    setCompressionNote(null);
    try {
      const result = await compressCoverImage(file);
      setBookModal((prev) =>
        prev
          ? {
              ...prev,
              coverImage: result.coverDataUrl,
              coverThumb: result.thumbDataUrl,
            }
          : null
      );
      setCompressionNote(
        `Compressed ${formatBytes(result.originalBytes)} → ${formatBytes(result.coverBytes)} cover & ${formatBytes(result.thumbBytes)} thumb (WebP).`
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Failed to compress image.', true);
    } finally {
      setCompressing(false);
    }
  };

  const handleSaveBook = (e: FormEvent) => {
    e.preventDefault();
    if (!bookModal) return;
    const title = bookModal.title.trim();
    if (!title) {
      onShowToast('Please enter a book title.', true);
      return;
    }

    const parsedPrice = Number(bookModal.price);
    const parsedOrder = Number(bookModal.displayOrder);
    const record: Book = {
      id: bookModal.id ?? createId('book'),
      title,
      subtitle: bookModal.subtitle.trim(),
      description: bookModal.description.trim(),
      coverImage: bookModal.coverImage.trim(),
      coverThumb: bookModal.coverThumb.trim() || undefined,
      coverColor: bookModal.coverColor,
      categoryId: bookModal.categoryId,
      price: Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : 0,
      superProfileUrl: bookModal.superProfileUrl.trim(),
      featured: bookModal.featured,
      status: bookModal.status,
      displayOrder: Number.isFinite(parsedOrder) ? parsedOrder : 1,
    };

    const nextBooks = bookModal.id
      ? catalog.books.map((b) => (b.id === bookModal.id ? record : b))
      : [...catalog.books, record];

    nextBooks.sort((a, b) => a.displayOrder - b.displayOrder);

    onUpdateCatalog(
      { ...catalog, books: nextBooks },
      bookModal.id ? `Updated “${record.title}”.` : `Added “${record.title}”.`
    );
    setBookModal(null);
  };

  const toggleBookFeatured = (book: Book) => {
    const nextBooks = catalog.books.map((b) =>
      b.id === book.id ? { ...b, featured: !b.featured } : b
    );
    onUpdateCatalog(
      { ...catalog, books: nextBooks },
      book.featured ? `Removed “${book.title}” from featured.` : `Featured “${book.title}”.`
    );
  };

  const toggleBookStatus = (book: Book) => {
    const nextStatus: PublicationStatus = book.status === 'published' ? 'draft' : 'published';
    const nextBooks = catalog.books.map((b) =>
      b.id === book.id ? { ...b, status: nextStatus } : b
    );
    onUpdateCatalog(
      { ...catalog, books: nextBooks },
      nextStatus === 'published' ? `Published “${book.title}”.` : `Moved “${book.title}” to draft.`
    );
  };

  const moveBook = (bookId: string, direction: -1 | 1) => {
    const idx = booksSorted.findIndex((b) => b.id === bookId);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= booksSorted.length) return;
    const reordered = [...booksSorted];
    const [item] = reordered.splice(idx, 1);
    reordered.splice(swapIdx, 0, item);
    const normalized = reordered.map((b, i) => ({ ...b, displayOrder: i + 1 }));
    onUpdateCatalog({ ...catalog, books: normalized });
  };

  const confirmDeleteBook = () => {
    if (!deleteBookTarget) return;
    const nextBooks = catalog.books.filter((b) => b.id !== deleteBookTarget.id);
    onUpdateCatalog(
      { ...catalog, books: nextBooks },
      `Deleted “${deleteBookTarget.title}”.`
    );
    setDeleteBookTarget(null);
  };

  /* ---------- Category Actions ---------- */
  const openNewCategory = () => {
    const nextOrder = categoriesSorted.length > 0
      ? Math.max(...categoriesSorted.map((c) => c.displayOrder)) + 1
      : 1;
    setCategoryModal({
      id: null,
      name: '',
      description: '',
      accentColor: '#DCE5DA',
      displayOrder: String(nextOrder),
    });
  };

  const openEditCategory = (cat: Category) => {
    setCategoryModal({
      id: cat.id,
      name: cat.name,
      description: cat.description,
      accentColor: cat.accentColor,
      displayOrder: String(cat.displayOrder),
    });
  };

  const handleSaveCategory = (e: FormEvent) => {
    e.preventDefault();
    if (!categoryModal) return;
    const name = categoryModal.name.trim();
    if (!name) {
      onShowToast('Please enter a category name.', true);
      return;
    }

    const parsedOrder = Number(categoryModal.displayOrder);
    const record: Category = {
      id: categoryModal.id ?? createId('cat'),
      name,
      slug: slugify(name),
      description: categoryModal.description.trim(),
      accentColor: categoryModal.accentColor,
      displayOrder: Number.isFinite(parsedOrder) ? parsedOrder : 1,
    };

    const nextCategories = categoryModal.id
      ? catalog.categories.map((c) => (c.id === categoryModal.id ? record : c))
      : [...catalog.categories, record];

    nextCategories.sort((a, b) => a.displayOrder - b.displayOrder);

    onUpdateCatalog(
      { ...catalog, categories: nextCategories },
      categoryModal.id ? `Updated category “${record.name}”.` : `Created category “${record.name}”.`
    );
    setCategoryModal(null);
  };

  const moveCategory = (catId: string, direction: -1 | 1) => {
    const idx = categoriesSorted.findIndex((c) => c.id === catId);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= categoriesSorted.length) return;
    const reordered = [...categoriesSorted];
    const [item] = reordered.splice(idx, 1);
    reordered.splice(swapIdx, 0, item);
    const normalized = reordered.map((c, i) => ({ ...c, displayOrder: i + 1 }));
    onUpdateCatalog({ ...catalog, categories: normalized });
  };

  const openDeleteCategory = (cat: Category) => {
    setDeleteCategoryTarget(cat);
    const fallback = categoriesSorted.find((c) => c.id !== cat.id);
    setReassignTargetId(fallback?.id ?? '');
  };

  const confirmDeleteCategory = () => {
    if (!deleteCategoryTarget) return;
    const nextCategories = catalog.categories.filter((c) => c.id !== deleteCategoryTarget.id);
    const nextBooks = catalog.books.map((b) =>
      b.categoryId === deleteCategoryTarget.id
        ? { ...b, categoryId: reassignTargetId }
        : b
    );
    onUpdateCatalog(
      { ...catalog, categories: nextCategories, books: nextBooks },
      `Deleted category “${deleteCategoryTarget.name}”.`
    );
    setDeleteCategoryTarget(null);
  };

  /* ---------- Settings & Import/Export ---------- */
  const handleCurrencyChange = (currency: CurrencyCode) => {
    onUpdateCatalog(
      { ...catalog, settings: { ...catalog.settings, currency } },
      `Display currency set to ${currency}.`
    );
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const sanitized = sanitizeCatalog(parsed);
      if (!sanitized) {
        onShowToast('Invalid catalog.json format.', true);
        return;
      }
      onUpdateCatalog(sanitized, `Imported ${sanitized.books.length} editions and ${sanitized.categories.length} categories.`);
    } catch {
      onShowToast('Could not read that JSON file.', true);
    }
  };

  return (
    <main className="admin-shell">
      <div className="container">
        <div className="admin-header">
          <div>
            <span className="eyebrow">Catalogue Management</span>
            <h1 className="admin-title">Notestalgia Studio</h1>
            <p className="section-subtitle" style={{ marginTop: 0 }}>
              Manage shelves, editions, display order, and checkout links right in your browser.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                exportCatalogFile(catalog);
                onShowToast('Downloaded catalog.json — replace src/data/catalog.json to publish.');
              }}
            >
              <Download size={14} />
              <span>Export catalog.json</span>
            </button>

            {tab === 'categories' ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={openNewCategory}>
                <Plus size={15} />
                <span>New Category</span>
              </button>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={openNewBook}>
                <Plus size={15} />
                <span>Add Edition</span>
              </button>
            )}
          </div>
        </div>

        <div className="admin-banner">
          <span>
            <strong>Zero-backend mode:</strong> Changes save automatically to this browser’s{' '}
            <code className="code-inline">localStorage</code> and update the storefront live. Export{' '}
            <code className="code-inline">catalog.json</code> to commit changes to git and deploy.
          </span>
        </div>

        <div className="admin-tabs" role="tablist" aria-label="Studio sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'books'}
            className={`admin-tab ${tab === 'books' ? 'active' : ''}`}
            onClick={() => setTab('books')}
          >
            <BookOpen size={15} />
            <span>Editions ({catalog.books.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'categories'}
            className={`admin-tab ${tab === 'categories' ? 'active' : ''}`}
            onClick={() => setTab('categories')}
          >
            <FolderKanban size={15} />
            <span>Categories ({catalog.categories.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'settings'}
            className={`admin-tab ${tab === 'settings' ? 'active' : ''}`}
            onClick={() => setTab('settings')}
          >
            <Settings size={15} />
            <span>Export &amp; Media Guide</span>
          </button>
        </div>

        {/* ---------- TAB: BOOKS ---------- */}
        {tab === 'books' && (
          <>
            <div className="admin-stats">
              <div className="stat-card">
                <div className="stat-label">Total Editions</div>
                <div className="stat-value">{catalog.books.length}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Published</div>
                <div className="stat-value">{publishedCount}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Featured</div>
                <div className="stat-value">{featuredCount}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Categories</div>
                <div className="stat-value">{catalog.categories.length}</div>
              </div>
            </div>

            <div className="admin-toolbar">
              <div className="search-wrap" style={{ maxWidth: '300px' }}>
                <Search size={15} className="search-icon" aria-hidden="true" />
                <input
                  type="search"
                  className="search-input"
                  placeholder="Filter editions…"
                  value={bookSearch}
                  onChange={(e) => setBookSearch(e.target.value)}
                />
              </div>

              <select
                className="sort-select"
                value={filterCatId}
                onChange={(e) => setFilterCatId(e.target.value)}
                aria-label="Filter by category"
              >
                <option value="all">All categories</option>
                {categoriesSorted.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Edition</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>Featured</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBooks.map((book) => {
                    const cat = categoriesById.get(book.categoryId);
                    const globalIdx = booksSorted.findIndex((b) => b.id === book.id);
                    return (
                      <tr key={book.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                            <span style={{ minWidth: '1.4rem', color: 'var(--ink-muted)' }}>
                              {book.displayOrder}
                            </span>
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() => moveBook(book.id, -1)}
                              disabled={globalIdx === 0}
                              title="Move up"
                              aria-label={`Move ${book.title} up`}
                            >
                              <ArrowUp size={14} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() => moveBook(book.id, 1)}
                              disabled={globalIdx === booksSorted.length - 1}
                              title="Move down"
                              aria-label={`Move ${book.title} down`}
                            >
                              <ArrowDown size={14} />
                            </button>
                          </div>
                        </td>
                        <td>
                          <div className="admin-book-cell">
                            <div className="admin-thumb">
                              <BookCover
                                src={book.coverImage}
                                thumbSrc={book.coverThumb}
                                title={book.title}
                                coverColor={book.coverColor}
                                sizes="42px"
                              />
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div className="admin-book-title">{book.title}</div>
                              <div className="admin-book-sub">
                                {book.subtitle || 'No subtitle'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          {cat ? (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.4rem',
                                fontSize: '0.84rem',
                              }}
                            >
                              <span
                                className="category-dot"
                                style={{ backgroundColor: cat.accentColor }}
                              />
                              {cat.name}
                            </span>
                          ) : (
                            <span style={{ color: 'var(--ink-subtle)' }}>Uncategorized</span>
                          )}
                        </td>
                        <td style={{ whiteSpace: 'nowrap', fontWeight: 500 }}>
                          {formatPrice(book.price, catalog.settings.currency)}
                        </td>
                        <td>
                          <button
                            type="button"
                            className={`status-pill ${book.status}`}
                            onClick={() => toggleBookStatus(book)}
                            title="Toggle publication status"
                          >
                            {book.status === 'published' ? 'Published' : 'Draft'}
                          </button>
                        </td>
                        <td>
                          <button
                            type="button"
                            className={`icon-btn ${book.featured ? 'featured-on' : ''}`}
                            onClick={() => toggleBookFeatured(book)}
                            aria-label={book.featured ? 'Unfeature edition' : 'Feature edition'}
                            title={book.featured ? 'Remove from featured' : 'Mark as featured'}
                          >
                            <Star
                              size={16}
                              fill={book.featured ? 'currentColor' : 'none'}
                            />
                          </button>
                        </td>
                        <td>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.25rem' }}>
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() => openEditBook(book)}
                              aria-label={`Edit ${book.title}`}
                              title="Edit"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn danger"
                              onClick={() => setDeleteBookTarget(book)}
                              aria-label={`Delete ${book.title}`}
                              title="Delete"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filteredBooks.length === 0 && (
                <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--ink-muted)' }}>
                  No editions match your current filter.
                </div>
              )}
            </div>
          </>
        )}

        {/* ---------- TAB: CATEGORIES ---------- */}
        {tab === 'categories' && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Editions</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categoriesSorted.map((cat, idx) => (
                  <tr key={cat.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                        <span style={{ minWidth: '1.4rem', color: 'var(--ink-muted)' }}>
                          {cat.displayOrder}
                        </span>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => moveCategory(cat.id, -1)}
                          disabled={idx === 0}
                          aria-label={`Move ${cat.name} up`}
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => moveCategory(cat.id, 1)}
                          disabled={idx === categoriesSorted.length - 1}
                          aria-label={`Move ${cat.name} down`}
                        >
                          <ArrowDown size={14} />
                        </button>
                      </div>
                    </td>
                    <td>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.55rem',
                          fontWeight: 700,
                          fontSize: '0.96rem',
                          color: 'var(--ink)',
                        }}
                      >
                        <span
                          className="category-dot"
                          style={{
                            width: '11px',
                            height: '11px',
                            backgroundColor: cat.accentColor,
                          }}
                        />
                        {cat.name}
                      </span>
                    </td>
                    <td style={{ color: 'var(--ink-muted)', maxWidth: '340px' }}>
                      {cat.description || '—'}
                    </td>
                    <td>{bookCountByCategory.get(cat.id) ?? 0}</td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.25rem' }}>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => openEditCategory(cat)}
                          aria-label={`Edit ${cat.name}`}
                          title="Rename / edit"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          onClick={() => openDeleteCategory(cat)}
                          aria-label={`Delete ${cat.name}`}
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {categoriesSorted.length === 0 && (
              <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--ink-muted)' }}>
                No categories yet. Click “New Category” to add your first shelf.
              </div>
            )}
          </div>
        )}

        {/* ---------- TAB: SETTINGS & MEDIA GUIDE ---------- */}
        {tab === 'settings' && (
          <div className="settings-grid">
            <div className="admin-card">
              <span className="eyebrow">Storefront Preferences</span>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--ink)', margin: '0.3rem 0 1rem' }}>
                Currency &amp; Catalogue File
              </h2>

              <div className="form-field" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label" htmlFor="currency-select">
                  Display Currency
                </label>
                <select
                  id="currency-select"
                  className="form-select"
                  value={catalog.settings.currency}
                  onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    exportCatalogFile(catalog);
                    onShowToast('Downloaded catalog.json.');
                  }}
                >
                  <Download size={14} />
                  <span>Export catalog.json</span>
                </button>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => importInputRef.current?.click()}
                >
                  <Upload size={14} />
                  <span>Import JSON</span>
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  onChange={handleImportJson}
                />

                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={onResetCatalog}
                >
                  <RotateCcw size={14} />
                  <span>Reset sample data</span>
                </button>
              </div>
            </div>

            <div className="admin-card">
              <span className="eyebrow">Performance &amp; Storage</span>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--ink)', margin: '0.3rem 0 0.55rem' }}>
                Keeping Book Covers Lightning Fast
              </h2>
              <ul className="guide-list">
                <li>
                  Store two compressed WebP sizes per book in{' '}
                  <code className="code-inline">public/covers/</code>:{' '}
                  <strong>400×533 px</strong> (~15–25 KB) for grid cards and{' '}
                  <strong>800×1066 px</strong> (~35–60 KB) for the detail modal.
                </li>
                <li>
                  Run <code className="code-inline">python scripts/optimize-covers.py</code>{' '}
                  to batch-crop and compress raw covers automatically.
                </li>
                <li>
                  Keeping &lt;100–200 optimized WebP covers inside git is completely fine
                  (~4–8 MB total). Move to Cloudflare R2 / ImageKit / Cloudinary once your
                  catalogue grows past a few hundred titles.
                </li>
                <li>
                  Set <code className="code-inline">coverThumb</code> alongside{' '}
                  <code className="code-inline">coverImage</code> so browsers automatically
                  fetch the lighter thumbnail on mobile and grid shelves via{' '}
                  <code className="code-inline">srcset</code>.
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* ---------- BOOK EDITOR MODAL ---------- */}
      {bookModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-editor-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBookModal(null);
          }}
        >
          <div className="modal-panel admin-modal">
            <button
              type="button"
              className="modal-close"
              onClick={() => setBookModal(null)}
              aria-label="Close editor"
            >
              <X size={18} />
            </button>

            <h2 id="book-editor-title" className="admin-modal-title">
              {bookModal.id ? 'Edit Edition' : 'Add New Edition'}
            </h2>

            <form onSubmit={handleSaveBook}>
              <div className="form-grid">
                <div className="form-field full">
                  <label className="form-label" htmlFor="bk-title">
                    Title *
                  </label>
                  <input
                    id="bk-title"
                    className="form-input"
                    required
                    value={bookModal.title}
                    onChange={(e) => setBookModal({ ...bookModal, title: e.target.value })}
                    placeholder="e.g. Slow Mornings"
                  />
                </div>

                <div className="form-field full">
                  <label className="form-label" htmlFor="bk-subtitle">
                    Subtitle
                  </label>
                  <input
                    id="bk-subtitle"
                    className="form-input"
                    value={bookModal.subtitle}
                    onChange={(e) => setBookModal({ ...bookModal, subtitle: e.target.value })}
                    placeholder="e.g. Notes on rest, paper & quiet living"
                  />
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="bk-cat">
                    Category
                  </label>
                  <select
                    id="bk-cat"
                    className="form-select"
                    value={bookModal.categoryId}
                    onChange={(e) => setBookModal({ ...bookModal, categoryId: e.target.value })}
                  >
                    <option value="">Uncategorized</option>
                    {categoriesSorted.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="bk-price">
                    Price ({catalog.settings.currency})
                  </label>
                  <input
                    id="bk-price"
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-input"
                    value={bookModal.price}
                    onChange={(e) => setBookModal({ ...bookModal, price: e.target.value })}
                  />
                </div>

                <div className="form-field full">
                  <label className="form-label" htmlFor="bk-url">
                    SuperProfile Checkout URL
                  </label>
                  <input
                    id="bk-url"
                    type="url"
                    className="form-input"
                    value={bookModal.superProfileUrl}
                    onChange={(e) =>
                      setBookModal({ ...bookModal, superProfileUrl: e.target.value })
                    }
                    placeholder="https://superprofile.bio/vp/your-book"
                  />
                </div>

                <div className="form-field full">
                  <label className="form-label" htmlFor="bk-cover">
                    Cover Image URL or Path
                  </label>
                  <input
                    id="bk-cover"
                    className="form-input"
                    value={bookModal.coverImage}
                    onChange={(e) => setBookModal({ ...bookModal, coverImage: e.target.value })}
                    placeholder="/covers/slow-mornings-800.webp or https://..."
                  />
                </div>

                <div className="form-field full">
                  <label className="form-label" htmlFor="bk-thumb">
                    Thumbnail Image URL or Path (optional, faster grid loading)
                  </label>
                  <input
                    id="bk-thumb"
                    className="form-input"
                    value={bookModal.coverThumb}
                    onChange={(e) => setBookModal({ ...bookModal, coverThumb: e.target.value })}
                    placeholder="/covers/slow-mornings-400.webp"
                  />
                </div>

                <div className="form-field full">
                  <span className="form-label">Or upload a cover image (auto-compressed to WebP)</span>
                  <div className="upload-row">
                    <div style={{ width: '54px', flexShrink: 0 }}>
                      <BookCover
                        src={bookModal.coverImage}
                        thumbSrc={bookModal.coverThumb || undefined}
                        title={bookModal.title || 'Preview'}
                        coverColor={bookModal.coverColor}
                        eager={true}
                        sizes="54px"
                      />
                    </div>
                    <div style={{ flex: 1, minWidth: '180px' }}>
                      <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                        <Upload size={14} />
                        <span>{compressing ? 'Compressing…' : 'Choose PNG / JPG / WebP'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="sr-only"
                          onChange={handleCoverUpload}
                          disabled={compressing}
                        />
                      </label>
                      <div className="form-hint" style={{ marginTop: '0.35rem' }}>
                        {compressionNote ??
                          'For production, commit WebP files under public/covers/ rather than inline uploads.'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="form-field full">
                  <span className="form-label">Instant Placeholder Paper Color</span>
                  <div className="swatch-row">
                    {EDITORIAL_SWATCHES.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        className={`swatch-btn ${bookModal.coverColor === sw.hex ? 'selected' : ''}`}
                        style={{ backgroundColor: sw.hex }}
                        title={sw.label}
                        aria-label={sw.label}
                        onClick={() => setBookModal({ ...bookModal, coverColor: sw.hex })}
                      />
                    ))}
                  </div>
                </div>

                <div className="form-field full">
                  <label className="form-label" htmlFor="bk-desc">
                    Description
                  </label>
                  <textarea
                    id="bk-desc"
                    className="form-textarea"
                    value={bookModal.description}
                    onChange={(e) => setBookModal({ ...bookModal, description: e.target.value })}
                    placeholder="Share what readers will find inside, format details, page count, and who it's for."
                  />
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="bk-status">
                    Publication Status
                  </label>
                  <select
                    id="bk-status"
                    className="form-select"
                    value={bookModal.status}
                    onChange={(e) =>
                      setBookModal({
                        ...bookModal,
                        status: e.target.value as PublicationStatus,
                      })
                    }
                  >
                    <option value="published">Published (visible on store)</option>
                    <option value="draft">Draft (hidden)</option>
                  </select>
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="bk-order">
                    Display Order
                  </label>
                  <input
                    id="bk-order"
                    type="number"
                    min="1"
                    className="form-input"
                    value={bookModal.displayOrder}
                    onChange={(e) => setBookModal({ ...bookModal, displayOrder: e.target.value })}
                  />
                </div>

                <div className="form-field full">
                  <label className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={bookModal.featured}
                      onChange={(e) => setBookModal({ ...bookModal, featured: e.target.checked })}
                    />
                    <span>Feature this edition in the hero &amp; editor’s shelf</span>
                  </label>
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setBookModal(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  {bookModal.id ? 'Save Changes' : 'Add Edition'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------- CATEGORY EDITOR MODAL ---------- */}
      {categoryModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cat-editor-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCategoryModal(null);
          }}
        >
          <div className="modal-panel admin-modal" style={{ maxWidth: '500px' }}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setCategoryModal(null)}
              aria-label="Close category editor"
            >
              <X size={18} />
            </button>

            <h2 id="cat-editor-title" className="admin-modal-title">
              {categoryModal.id ? 'Edit Category' : 'New Category'}
            </h2>

            <form onSubmit={handleSaveCategory}>
              <div className="form-grid">
                <div className="form-field full">
                  <label className="form-label" htmlFor="cat-name">
                    Category Name *
                  </label>
                  <input
                    id="cat-name"
                    className="form-input"
                    required
                    value={categoryModal.name}
                    onChange={(e) =>
                      setCategoryModal({ ...categoryModal, name: e.target.value })
                    }
                    placeholder="e.g. Travel Guides"
                  />
                </div>

                <div className="form-field full">
                  <label className="form-label" htmlFor="cat-desc">
                    Short Description
                  </label>
                  <input
                    id="cat-desc"
                    className="form-input"
                    value={categoryModal.description}
                    onChange={(e) =>
                      setCategoryModal({ ...categoryModal, description: e.target.value })
                    }
                    placeholder="A quiet one-line note shown beside this shelf"
                  />
                </div>

                <div className="form-field full">
                  <span className="form-label">Accent Tint</span>
                  <div className="swatch-row">
                    {EDITORIAL_SWATCHES.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        className={`swatch-btn ${categoryModal.accentColor === sw.hex ? 'selected' : ''}`}
                        style={{ backgroundColor: sw.hex }}
                        title={sw.label}
                        aria-label={sw.label}
                        onClick={() =>
                          setCategoryModal({ ...categoryModal, accentColor: sw.hex })
                        }
                      />
                    ))}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="cat-order">
                    Display Order
                  </label>
                  <input
                    id="cat-order"
                    type="number"
                    min="1"
                    className="form-input"
                    value={categoryModal.displayOrder}
                    onChange={(e) =>
                      setCategoryModal({ ...categoryModal, displayOrder: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setCategoryModal(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  {categoryModal.id ? 'Save Category' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------- DELETE BOOK CONFIRM ---------- */}
      {deleteBookTarget && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteBookTarget(null);
          }}
        >
          <div className="modal-panel admin-modal" style={{ maxWidth: '440px' }}>
            <h2 className="admin-modal-title">Remove Edition?</h2>
            <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.93rem' }}>
              “{deleteBookTarget.title}” will be removed from the catalogue. You can always
              re-import an exported <code className="code-inline">catalog.json</code> later.
            </p>
            <div className="form-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setDeleteBookTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={confirmDeleteBook}
              >
                Delete Edition
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------- DELETE CATEGORY CONFIRM ---------- */}
      {deleteCategoryTarget && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteCategoryTarget(null);
          }}
        >
          <div className="modal-panel admin-modal" style={{ maxWidth: '460px' }}>
            <h2 className="admin-modal-title">Delete Category?</h2>
            <p style={{ margin: '0 0 1rem', color: 'var(--ink-muted)', fontSize: '0.93rem' }}>
              Deleting <strong>{deleteCategoryTarget.name}</strong> removes this shelf from the
              filter bar.
              {(bookCountByCategory.get(deleteCategoryTarget.id) ?? 0) > 0 &&
                ` Choose where to move its ${bookCountByCategory.get(deleteCategoryTarget.id)} edition(s):`}
            </p>

            {(bookCountByCategory.get(deleteCategoryTarget.id) ?? 0) > 0 && (
              <div className="form-field">
                <label className="form-label" htmlFor="reassign-select">
                  Reassign editions to
                </label>
                <select
                  id="reassign-select"
                  className="form-select"
                  value={reassignTargetId}
                  onChange={(e) => setReassignTargetId(e.target.value)}
                >
                  <option value="">Leave uncategorized</option>
                  {categoriesSorted
                    .filter((c) => c.id !== deleteCategoryTarget.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setDeleteCategoryTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={confirmDeleteCategory}
              >
                Delete Category
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
