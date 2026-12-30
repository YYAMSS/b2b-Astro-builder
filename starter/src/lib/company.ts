import companyData from '../data/company.json';

type FactRecord = {
  value: unknown;
  display: string;
  status: string;
  source: string;
};

const factsMap = (companyData.facts || {}) as Record<string, FactRecord>;

export const businessModel: string = companyData.business_model || 'trading';

export function fact(id: string, fallback = ''): string {
  const entry = factsMap[id];
  return entry ? entry.display : fallback;
}

export function factValue<T = string>(id: string, fallback: T): T {
  const entry = factsMap[id];
  return entry ? (entry.value as T) : fallback;
}

export function hasFact(id: string): boolean {
  return Boolean(factsMap[id]);
}

export function allFacts(): Record<string, FactRecord> {
  return factsMap;
}
