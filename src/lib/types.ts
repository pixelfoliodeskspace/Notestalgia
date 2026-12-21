export type PublicationStatus = 'published' | 'draft';

export type CurrencyCode = 'INR' | 'USD' | 'GBP' | 'EUR';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  accentColor: string;
  displayOrder: number;
}

export interface Book {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  coverImage: string;
  coverThumb?: string;
  coverColor: string;
  categoryId: string;
  price: number;
  superProfileUrl: string;
  featured: boolean;
  status: PublicationStatus;
  displayOrder: number;
}

export interface StoreSettings {
  currency: CurrencyCode;
  storeName: string;
}

export interface CatalogData {
  version: number;
  settings: StoreSettings;
  categories: Category[];
  books: Book[];
}
