import seedCatalog from '../data/catalog.json';
import type { Book, CatalogData, Category, CurrencyCode } from './types';

const STORAGE_KEY = 'notestalgia.catalog.v1';

const VALID_CURRENCIES: CurrencyCode[] = ['INR', 'USD', 'GBP', 'EUR'];

function normalizeCategory(raw: Partial<Category>, index: number): Category | null {
  if (!raw || typeof raw.name !== 'string' || !raw.name.trim()) return null;
  const name = raw.name.trim();
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `cat-${index + 1}`,
    name,
    slug: typeof raw.slug === 'string' && raw.slug.trim() ? raw.slug.trim() : name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    description: typeof raw.description === 'string' ? raw.description.trim() : '',
    accentColor: typeof raw.accentColor === 'string' && raw.accentColor.trim() ? raw.accentColor.trim() : '#DCE5DA',
    displayOrder: Number.isFinite(raw.displayOrder) ? Number(raw.displayOrder) : index + 1,
  };
}

function normalizeBook(raw: Partial<Book>, index: number): Book | null {
  if (!raw || typeof raw.title !== 'string' || !raw.title.trim()) return null;
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `book-${index + 1}`,
    title: raw.title.trim(),
    subtitle: typeof raw.subtitle === 'string' ? raw.subtitle.trim() : '',
    description: typeof raw.description === 'string' ? raw.description.trim() : '',
    coverImage: typeof raw.coverImage === 'string' ? raw.coverImage.trim() : '',
    coverThumb: typeof raw.coverThumb === 'string' && raw.coverThumb.trim() ? raw.coverThumb.trim() : undefined,
    coverColor: typeof raw.coverColor === 'string' && raw.coverColor.trim() ? raw.coverColor.trim() : '#F3EDE2',
    categoryId: typeof raw.categoryId === 'string' ? raw.categoryId.trim() : '',
    price: Number.isFinite(Number(raw.price)) && Number(raw.price) >= 0 ? Number(raw.price) : 0,
    superProfileUrl: typeof raw.superProfileUrl === 'string' ? raw.superProfileUrl.trim() : '',
    featured: Boolean(raw.featured),
    status: raw.status === 'draft' ? 'draft' : 'published',
    displayOrder: Number.isFinite(Number(raw.displayOrder)) ? Number(raw.displayOrder) : index + 1,
  };
}

export function getSeedCatalog(): CatalogData {
  return structuredClone(seedCatalog) as CatalogData;
}

export function sanitizeCatalog(input: unknown): CatalogData | null {
  if (!input || typeof input !== 'object') return null;
  const obj = input as Partial<CatalogData>;
  if (!Array.isArray(obj.categories) || !Array.isArray(obj.books)) return null;

  const categories = obj.categories
    .map((item, idx) => normalizeCategory(item, idx))
    .filter((item): item is Category => item !== null)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const books = obj.books
    .map((item, idx) => normalizeBook(item, idx))
    .filter((item): item is Book => item !== null)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const currencyCandidate = obj.settings?.currency;
  const currency: CurrencyCode =
    currencyCandidate && VALID_CURRENCIES.includes(currencyCandidate) ? currencyCandidate : 'INR';

  return {
    version: 1,
    settings: {
      currency,
      storeName: typeof obj.settings?.storeName === 'string' && obj.settings.storeName.trim()
        ? obj.settings.storeName.trim()
        : 'notestalgia.',
    },
    categories,
    books,
  };
}

export function loadCatalog(): CatalogData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getSeedCatalog();
    const parsed = JSON.parse(raw);
    return sanitizeCatalog(parsed) ?? getSeedCatalog();
  } catch {
    return getSeedCatalog();
  }
}

export function saveCatalog(catalog: CatalogData): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(catalog));
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof DOMException && err.name === 'QuotaExceededError'
        ? 'Browser storage is full. Try using smaller WebP cover files or placing covers in /public/covers/ instead of inline uploads.'
        : 'Could not save changes to browser storage.';
    return { ok: false, error: message };
  }
}

export function resetCatalog(): CatalogData {
  const seed = getSeedCatalog();
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  return seed;
}

export function exportCatalogFile(catalog: CatalogData): void {
  const payload = JSON.stringify(catalog, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'catalog.json';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
