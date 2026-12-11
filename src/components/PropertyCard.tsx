"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Heart,
  BedDouble,
  Bath,
  Car,
  Maximize2,
  MapPin,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  PropertyDTO,
  PROPERTY_TYPE_LABELS,
  formatCurrency,
} from "@/types/property";

interface PropertyCardProps {
  property: PropertyDTO;
  isSelected?: boolean;
  isFavorited?: boolean;
  onHover?: (id: string | null) => void;
  onToggleFavorite?: (id: string) => void;
}

export function PropertyCard({
  property,
  isSelected,
  isFavorited,
  onHover,
  onToggleFavorite,
}: PropertyCardProps) {
  const [imgIdx, setImgIdx] = useState(0);
  const images =
    property.images.length > 0
      ? property.images
      : [
          "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80",
        ];

  const prevImg = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIdx((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const nextImg = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIdx((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  return (
    <Link
      href={`/imoveis/${property.id}`}
      onMouseEnter={() => onHover?.(property.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`group block bg-white rounded-2xl overflow-hidden border transition-all duration-200 ${
        isSelected
          ? "border-amber-500 ring-2 ring-amber-500/25 shadow-lg"
          : "border-slate-200 hover:border-slate-300 hover:shadow-md"
      }`}
    >
      <div className="relative h-52 bg-slate-200 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={images[imgIdx]}
          alt={property.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />

        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-semibold shadow-sm ${
              property.purpose === "BUY"
                ? "bg-slate-900 text-white"
                : "bg-emerald-600 text-white"
            }`}
          >
            {property.purpose === "BUY" ? "Venda" : "Aluguel"}
          </span>
          <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-white/95 text-slate-800 shadow-sm">
            {PROPERTY_TYPE_LABELS[property.type] || property.type}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggleFavorite?.(property.id);
          }}
          aria-label="Favoritar imóvel"
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow-sm transition-colors"
        >
          <Heart
            className={`w-4 h-4 ${
              isFavorited ? "fill-rose-500 text-rose-500" : "text-slate-700"
            }`}
          />
        </button>

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevImg}
              className="opacity-0 group-hover:opacity-100 absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/50 text-white flex items-center justify-center transition-opacity"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={nextImg}
              className="opacity-0 group-hover:opacity-100 absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/50 text-white flex items-center justify-center transition-opacity"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        <div className="absolute bottom-2.5 left-3 px-2 py-0.5 rounded bg-black/60 text-white text-[11px] font-mono">
          {property.code}
        </div>
      </div>

      <div className="p-4">
        <div className="flex items-baseline justify-between gap-2">
          <div className="text-xl font-bold text-slate-900">
            {formatCurrency(property.price)}
            {property.purpose === "RENT" && (
              <span className="text-xs font-normal text-slate-500">/mês</span>
            )}
          </div>
          {property.featured && (
            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
              Destaque
            </span>
          )}
        </div>

        {(property.condoFee > 0 || property.iptu > 0) && (
          <p className="text-xs text-slate-500 mt-0.5">
            {property.condoFee > 0 && `Cond. ${formatCurrency(property.condoFee)}`}
            {property.condoFee > 0 && property.iptu > 0 && " • "}
            {property.iptu > 0 && `IPTU ${formatCurrency(property.iptu)}/mês`}
          </p>
        )}

        <h3 className="font-semibold text-slate-900 mt-2 line-clamp-1">
          {property.title}
        </h3>

        <p className="flex items-center gap-1 text-xs text-slate-600 mt-1 line-clamp-1">
          <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          {property.address} — {property.neighborhood}, {property.city}/PE
        </p>

        <div className="grid grid-cols-4 gap-2 mt-3.5 pt-3 border-t border-slate-100 text-xs text-slate-600">
          <div className="flex items-center gap-1" title="Área útil">
            <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
            <span>{property.area}m²</span>
          </div>
          <div className="flex items-center gap-1" title="Quartos">
            <BedDouble className="w-3.5 h-3.5 text-slate-400" />
            <span>{property.bedrooms}</span>
          </div>
          <div className="flex items-center gap-1" title="Banheiros">
            <Bath className="w-3.5 h-3.5 text-slate-400" />
            <span>{property.bathrooms}</span>
          </div>
          <div className="flex items-center gap-1" title="Vagas">
            <Car className="w-3.5 h-3.5 text-slate-400" />
            <span>{property.parkingSpaces}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
