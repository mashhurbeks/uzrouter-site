export interface Package {
  id: string;
  usd: number;
  uzs: number;
}

export const packages: Package[] = [
  { id: 'usd5', usd: 5, uzs: 89_000 },
  { id: 'usd10', usd: 10, uzs: 169_000 },
  { id: 'usd20', usd: 20, uzs: 329_000 },
];

export const packageById = (id: string): Package | undefined => packages.find((p) => p.id === id);

/** So'm paid per 1 USD of credit, rounded to whole so'm. */
export const ratePerUsd = (p: Package): number => Math.round(p.uzs / p.usd);
