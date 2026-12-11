"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Search,
  SlidersHorizontal,
  Map as MapIcon,
  List,
  X,
  Building2,
} from "lucide-react";
import { PropertyDTO } from "@/types/property";
import { PropertyCard } from "@/components/PropertyCard";
import { PropertyMap } from "@/components/PropertyMap";
import { useAuth } from "@/components/AuthContext";

const CITIES = ["ALL", "Recife", "Olinda", "Paulista", "Igarassu", "Abreu e Lima"];

export default function HomePage() {
  const { user } = useAuth();
  const [properties, setProperties] = useState<PropertyDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Filtros
  const [purpose, setPurpose] = useState("ALL");
  const [city, setCity] = useState("ALL");
  const [type, setType] = useState("ALL");
  const [bedrooms, setBedrooms] = useState("0");
  const [parkingSpaces, setParkingSpaces] = useState("0");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minArea, setMinArea] = useState("");
  const [search, setSearch] = useState("");

  const fetchProperties = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (purpose !== "ALL") params.set("purpose", purpose);
      if (city !== "ALL") params.set("city", city);
      if (type !== "ALL") params.set("type", type);
      if (bedrooms !== "0") params.set("bedrooms", bedrooms);
      if (parkingSpaces !== "0") params.set("parkingSpaces", parkingSpaces);
      if (minPrice) params.set("minPrice", minPrice);
      if (maxPrice) params.set("maxPrice", maxPrice);
      if (minArea) params.set("minArea", minArea);
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`/api/properties?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setProperties(data.properties || []);
      }
    } finally {
      setLoading(false);
    }
  }, [purpose, city, type, bedrooms, parkingSpaces, minPrice, maxPrice, minArea, search]);

  useEffect(() => {
    fetchProperties();
  }, [fetchProperties]);

  useEffect(() => {
    if (!user) {
      setFavoriteIds([]);
      return;
    }
    fetch("/api/favorites")
      .then((r) => r.json())
      .then((d) => setFavoriteIds(d.favoriteIds || []))
      .catch(() => {});
  }, [user]);

  const handleToggleFavorite = async (propertyId: string) => {
    if (!user) {
      window.location.href = "/login";
      return;
    }
    const res = await fetch("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ propertyId }),
    });
    if (res.ok) {
      const data = await res.json();
      setFavoriteIds((prev) =>
        data.favorited
          ? [...prev, propertyId]
          : prev.filter((id) => id !== propertyId)
      );
    }
  };

  const clearFilters = () => {
    setPurpose("ALL");
    setCity("ALL");
    setType("ALL");
    setBedrooms("0");
    setParkingSpaces("0");
    setMinPrice("");
    setMaxPrice("");
    setMinArea("");
    setSearch("");
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Barra de Filtros Rápidos */}
      <section className="sticky top-16 z-30 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-slate-100 p-1">
              {[
                { val: "ALL", label: "Todos" },
                { val: "BUY", label: "Comprar" },
                { val: "RENT", label: "Alugar" },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setPurpose(opt.val)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    purpose === opt.val
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por bairro, rua ou código (ex: LIA-1001)..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
              />
            </div>

            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="ALL">Todos os tipos</option>
              <option value="APARTMENT">Apartamento</option>
              <option value="HOUSE">Casa</option>
              <option value="PENTHOUSE">Cobertura</option>
              <option value="COMMERCIAL">Comercial</option>
              <option value="LAND">Terreno / Lote</option>
            </select>

            <select
              value={bedrooms}
              onChange={(e) => setBedrooms(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="0">Quartos</option>
              <option value="1">1+ quarto</option>
              <option value="2">2+ quartos</option>
              <option value="3">3+ quartos</option>
              <option value="4">4+ quartos</option>
            </select>

            <button
              type="button"
              onClick={() => setShowAdvanced(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-700"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Mais Filtros
            </button>
          </div>

          {/* Atalhos rápidos das cidades foco em Pernambuco */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="text-xs text-slate-500 font-medium mr-1 shrink-0">
              Pernambuco:
            </span>
            {CITIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCity(c)}
                className={`px-3 py-1 rounded-full text-xs font-medium shrink-0 transition-colors ${
                  city === c
                    ? "bg-amber-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {c === "ALL" ? "Todas as cidades" : c}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Split View: Lista à esquerda + Mapa fixo à direita */}
      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 flex-1">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              {loading
                ? "Buscando imóveis em Pernambuco..."
                : `${properties.length} ${
                    properties.length === 1 ? "imóvel encontrado" : "imóveis encontrados"
                  }${city !== "ALL" ? ` em ${city}` : " na Região Metropolitana do Recife"}`}
            </h1>
            <p className="text-xs text-slate-500">
              Imóveis demonstrativos com endereços reais em Recife, Olinda, Paulista, Igarassu e Abreu e Lima.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Coluna Lista */}
          <div
            className={`lg:col-span-7 ${
              mobileView === "map" ? "hidden lg:block" : "block"
            }`}
          >
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-80 rounded-2xl bg-slate-200 animate-pulse"
                  />
                ))}
              </div>
            ) : properties.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
                <Building2 className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                <h2 className="text-base font-semibold text-slate-900">
                  Nenhum imóvel encontrado com esses filtros
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Tente ampliar a faixa de preço ou limpar os filtros selecionados.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800"
                >
                  Limpar filtros
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {properties.map((prop) => (
                  <PropertyCard
                    key={prop.id}
                    property={prop}
                    isSelected={selectedId === prop.id}
                    isFavorited={favoriteIds.includes(prop.id)}
                    onHover={setSelectedId}
                    onToggleFavorite={handleToggleFavorite}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Coluna Mapa Fixo (Split Screen) */}
          <div
            className={`lg:col-span-5 lg:sticky lg:top-44 h-[70vh] lg:h-[calc(100vh-195px)] ${
              mobileView === "list" ? "hidden lg:block" : "block"
            }`}
          >
            <PropertyMap
              properties={properties}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          </div>
        </div>
      </div>

      {/* Botão flutuante Mobile: Ver Mapa / Ver Lista */}
      <button
        type="button"
        onClick={() => setMobileView(mobileView === "list" ? "map" : "list")}
        className="lg:hidden fixed bottom-5 left-1/2 -translate-x-1/2 z-40 px-5 py-3 rounded-full bg-slate-900 text-white shadow-xl flex items-center gap-2 text-sm font-semibold"
      >
        {mobileView === "list" ? (
          <>
            <MapIcon className="w-4 h-4 text-amber-400" />
            Ver Mapa
          </>
        ) : (
          <>
            <List className="w-4 h-4 text-amber-400" />
            Ver Lista
          </>
        )}
      </button>

      {/* Modal de Filtros Avançados */}
      {showAdvanced && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Filtros Avançados</h2>
              <button
                type="button"
                onClick={() => setShowAdvanced(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Preço Mínimo (R$)
                </label>
                <input
                  type="number"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="Ex: 200000"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Preço Máximo (R$)
                </label>
                <input
                  type="number"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="Ex: 1500000"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Área mínima (m²)
                </label>
                <input
                  type="number"
                  value={minArea}
                  onChange={(e) => setMinArea(e.target.value)}
                  placeholder="Ex: 60"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Vagas de garagem
                </label>
                <select
                  value={parkingSpaces}
                  onChange={(e) => setParkingSpaces(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                >
                  <option value="0">Qualquer</option>
                  <option value="1">1+ vaga</option>
                  <option value="2">2+ vagas</option>
                  <option value="3">3+ vagas</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                Limpar tudo
              </button>
              <button
                type="button"
                onClick={() => setShowAdvanced(false)}
                className="px-5 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800"
              >
                Aplicar filtros
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
