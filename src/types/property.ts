export interface PropertyDTO {
  id: string;
  code: string;
  title: string;
  description: string;
  purpose: "BUY" | "RENT";
  type: "APARTMENT" | "HOUSE" | "PENTHOUSE" | "COMMERCIAL" | "LAND";
  status: "APPROVED" | "PENDING" | "REJECTED";
  price: number;
  condoFee: number;
  iptu: number;
  area: number;
  bedrooms: number;
  bathrooms: number;
  suites: number;
  parkingSpaces: number;
  address: string;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string | null;
  latitude: number;
  longitude: number;
  images: string[];
  amenities: string[];
  featured: boolean;
  createdAt: string;
  owner?: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
  } | null;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatCompactPrice(value: number): string {
  if (value >= 1_000_000) {
    return `R$ ${(value / 1_000_000).toFixed(2).replace(".", ",")}M`;
  }
  if (value >= 1_000) {
    return `R$ ${(value / 1_000).toFixed(0)} mil`;
  }
  return `R$ ${value}`;
}

export const PROPERTY_TYPE_LABELS: Record<string, string> = {
  APARTMENT: "Apartamento",
  HOUSE: "Casa",
  PENTHOUSE: "Cobertura",
  COMMERCIAL: "Comercial",
  LAND: "Terreno / Lote",
};
