"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import {
  Search,
  SlidersHorizontal,
  X,
  Building2,
  Newspaper,
  ArrowRight,
  Calendar,
} from "lucide-react";
import { PropertyDTO } from "@/types/property";
import { PropertyCard } from "@/components/PropertyCard";
import { PropertyMap } from "@/components/PropertyMap";
import { useAuth } from "@/components/AuthContext";

const CITIES = ["ALL", "Recife", "Olinda", "Paulista", "Igarassu", "Abreu e Lima"];

interface HomeBlogPost {
  id: string;
  title: string;
  summary: string;
  imageUrl: string | null;
  sourceName: string;
  sourceUrl: string;
  category: string;
  publishedAt: string;
}

export default function HomePage() {
  const { user } = useAuth();
  const [properties, setProperties] = useState<PropertyDTO[]>([]);
  const [blogPosts, setBlogPosts] = useState<HomeBlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Ref para carrossel mobile arrastável + sincronização com mapa
  const carouselRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragScrollLeftRef = useRef(0);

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
        const list = data.properties || [];
        setProperties(list);
        if (list.length > 0 && !selectedId) {
          setSelectedId(list[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [purpose, city, type, bedrooms, parkingSpaces, minPrice, maxPrice, minArea, search, selectedId]);

  useEffect(() => {
    fetchProperties();
  }, [fetchProperties]);

  useEffect(() => {
    fetch("/api/blog")
      .then((r) => r.json())
      .then((d) => setBlogPosts((d.posts || []).slice(0, 3)))
      .catch(() => {});
  }, []);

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

  // Detecta qual card está centralizado ao rolar o carrossel mobile e ilumina no mapa abaixo
  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el || properties.length === 0) return;
    const center = el.scrollLeft + el.clientWidth / 2;
    let closestId: string | null = null;
    let minDist = Infinity;
    Array.from(el.children).forEach((child) => {
      const node = child as HTMLElement;
      const id = node.dataset.propId;
      if (!id) return;
      const nodeCenter = node.offsetLeft + node.offsetWidth / 2;
      const dist = Math.abs(center - nodeCenter);
      if (dist < minDist) {
        minDist = dist;
        closestId = id;
      }
    });
    if (closestId && closestId !== selectedId) {
      setSelectedId(closestId);
    }
  };

  // Drag-to-scroll para carrossel (estilo gastro)
  const onMouseDownDrag = (e: React.MouseEvent) => {
    const el = carouselRef.current;
    if (!el) return;
    isDraggingRef.current = true;
    dragStartXRef.current = e.pageX - el.offsetLeft;
    dragScrollLeftRef.current = el.scrollLeft;
  };
  const onMouseMoveDrag = (e: React.MouseEvent) => {
    if (!isDraggingRef.current || !carouselRef.current) return;
    e.preventDefault();
    const x = e.pageX - carouselRef.current.offsetLeft;
    const walk = (x - dragStartXRef.current) * 1.4;
    carouselRef.current.scrollLeft = dragScrollLeftRef.current - walk;
  };
  const onMouseUpDrag = () => {
    isDraggingRef.current = false;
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
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-2.5 sm:py-3 space-y-2">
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

            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Bairro, rua ou código..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
              />
            </div>

            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="hidden sm:block px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700"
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
              className="hidden md:block px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700"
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
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-700"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filtros
            </button>
          </div>

          {/* Carrossel horizontal de cidades (arrastável no mobile) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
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
                {c === "ALL" ? "Todas" : c}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Conteúdo Principal */}
      <div className="max-w-[1440px] w-full mx-auto px-3 sm:px-6 py-4 sm:py-5 flex-1 space-y-10">
        <div>
          <div className="mb-3 sm:mb-4">
            <h1 className="text-base sm:text-xl font-bold text-slate-900">
              {loading
                ? "Buscando imóveis em Pernambuco..."
                : `${properties.length} ${
                    properties.length === 1 ? "imóvel encontrado" : "imóveis encontrados"
                  }${city !== "ALL" ? ` em ${city}` : " na Região Metropolitana do Recife"}`}
            </h1>
            <p className="text-xs text-slate-500">
              Deslize os cards no celular ou passe o mouse no computador para iluminar o preço no mapa.
            </p>
          </div>

          {/* VERSÃO MOBILE (< lg): Carrossel arrastável em cima + Mapa sincronizado embaixo */}
          <div className="lg:hidden space-y-4">
            {loading ? (
              <div className="h-72 rounded-2xl bg-slate-200 animate-pulse" />
            ) : properties.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
                <Building2 className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-900">
                  Nenhum imóvel encontrado
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-3 px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg"
                >
                  Limpar filtros
                </button>
              </div>
            ) : (
              <>
                <div
                  ref={carouselRef}
                  onScroll={handleCarouselScroll}
                  onMouseDown={onMouseDownDrag}
                  onMouseMove={onMouseMoveDrag}
                  onMouseUp={onMouseUpDrag}
                  onMouseLeave={onMouseUpDrag}
                  className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory pb-2 cursor-grab active:cursor-grabbing"
                >
                  {properties.map((prop) => (
                    <div
                      key={prop.id}
                      data-prop-id={prop.id}
                      className="w-[82vw] max-w-[330px] shrink-0 snap-center"
                    >
                      <PropertyCard
                        property={prop}
                        isSelected={selectedId === prop.id}
                        isFavorited={favoriteIds.includes(prop.id)}
                        onHover={setSelectedId}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    </div>
                  ))}
                </div>

                <div className="h-[340px]">
                  <PropertyMap
                    properties={properties}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                  />
                </div>
              </>
            )}
          </div>

          {/* VERSÃO DESKTOP (>= lg): Split View (Lista à esquerda + Mapa fixo à direita) */}
          <div className="hidden lg:grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7">
              {loading ? (
                <div className="grid grid-cols-2 gap-4">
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
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-4 px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800"
                  >
                    Limpar filtros
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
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

            <div className="lg:col-span-5 lg:sticky lg:top-44 h-[calc(100vh-195px)]">
              <PropertyMap
                properties={properties}
                selectedId={selectedId}
                onSelect={setSelectedId}
              />
            </div>
          </div>
        </div>

        {/* Seção Resumida do Blog na Página Inicial */}
        {blogPosts.length > 0 && (
          <section className="pt-6 border-t border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Newspaper className="w-5 h-5 text-amber-600" />
                  Notícias & Mercado Imobiliário em PE
                </h2>
                <p className="text-xs text-slate-500">
                  Destaques recentes de construtoras e portais pernambucanos.
                </p>
              </div>
              <Link
                href="/blog"
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-amber-700 hover:text-amber-800"
              >
                Ver todas <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {blogPosts.map((post) => (
                <Link
                  key={post.id}
                  href="/blog"
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col"
                >
                  {post.imageUrl && (
                    <div className="h-36 bg-slate-200 overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={post.imageUrl}
                        alt={post.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                        <span className="font-semibold text-amber-700">
                          {post.category}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(post.publishedAt).toLocaleDateString("pt-BR")}
                        </span>
                      </div>
                      <h3 className="font-bold text-sm text-slate-900 line-clamp-2">
                        {post.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                        {post.summary}
                      </p>
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 pt-2 border-t border-slate-100">
                      Fonte: {post.sourceName}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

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

            <div className="grid grid-cols-2 gap-3 sm:hidden">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Tipo
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                >
                  <option value="ALL">Todos</option>
                  <option value="APARTMENT">Apartamento</option>
                  <option value="HOUSE">Casa</option>
                  <option value="PENTHOUSE">Cobertura</option>
                  <option value="COMMERCIAL">Comercial</option>
                  <option value="LAND">Terreno</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Quartos
                </label>
                <select
                  value={bedrooms}
                  onChange={(e) => setBedrooms(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                >
                  <option value="0">Qualquer</option>
                  <option value="1">1+</option>
                  <option value="2">2+</option>
                  <option value="3">3+</option>
                  <option value="4">4+</option>
                </select>
              </div>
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
