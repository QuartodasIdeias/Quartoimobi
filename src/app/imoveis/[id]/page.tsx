"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  BedDouble,
  Bath,
  Car,
  Maximize2,
  MapPin,
  CheckCircle2,
  Phone,
  Calendar,
} from "lucide-react";
import {
  PropertyDTO,
  PROPERTY_TYPE_LABELS,
  formatCurrency,
} from "@/types/property";
import { PropertyMap } from "@/components/PropertyMap";
import { PropertyCard } from "@/components/PropertyCard";

export default function PropertyDetailsPage() {
  const params = useParams<{ id: string }>();
  const [property, setProperty] = useState<PropertyDTO | null>(null);
  const [similarProperties, setSimilarProperties] = useState<PropertyDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [visitSent, setVisitSent] = useState(false);
  const [visitPhone, setVisitPhone] = useState("");
  const [visitDate, setVisitDate] = useState("Amanhã às 14:00");
  const [visitError, setVisitError] = useState("");

  useEffect(() => {
    if (!params?.id) return;
    fetch(`/api/properties/${params.id}`)
      .then((r) => r.json())
      .then((d) => {
        setProperty(d.property || null);
        setSimilarProperties(d.similarProperties || []);
      })
      .finally(() => setLoading(false));
  }, [params?.id]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="h-96 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Imóvel não encontrado</h1>
        <Link
          href="/"
          className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar ao catálogo
        </Link>
      </div>
    );
  }

  const images =
    property.images.length > 0
      ? property.images
      : [
          "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
        ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar para imóveis em Pernambuco
        </Link>
        <span className="px-3 py-1 rounded-full bg-slate-900 text-white text-xs font-mono">
          {property.code}
        </span>
      </div>

      {/* Galeria */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 h-80 sm:h-[420px] rounded-2xl overflow-hidden bg-slate-200">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={images[activeImage]}
            alt={property.title}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="grid grid-cols-3 lg:grid-cols-1 gap-3">
          {images.slice(0, 3).map((img, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveImage(idx)}
              className={`h-24 lg:h-[132px] rounded-xl overflow-hidden border-2 transition-all ${
                activeImage === idx
                  ? "border-amber-500 ring-2 ring-amber-500/20"
                  : "border-transparent opacity-80 hover:opacity-100"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Coluna Principal */}
        <div className="lg:col-span-2 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-900 text-white">
                {property.purpose === "BUY" ? "Venda" : "Aluguel"}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                {PROPERTY_TYPE_LABELS[property.type] || property.type}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              {property.title}
            </h1>
            <p className="flex items-center gap-1.5 text-slate-600 mt-2">
              <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
              {property.address} — {property.neighborhood}, {property.city}/PE
              {property.zipCode && ` • CEP ${property.zipCode}`}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-4 rounded-2xl border border-slate-200">
            <div className="flex items-center gap-2.5">
              <Maximize2 className="w-5 h-5 text-amber-600" />
              <div>
                <div className="text-xs text-slate-500">Área útil</div>
                <div className="font-bold text-slate-900">{property.area} m²</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <BedDouble className="w-5 h-5 text-amber-600" />
              <div>
                <div className="text-xs text-slate-500">Quartos</div>
                <div className="font-bold text-slate-900">
                  {property.bedrooms} ({property.suites} suítes)
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Bath className="w-5 h-5 text-amber-600" />
              <div>
                <div className="text-xs text-slate-500">Banheiros</div>
                <div className="font-bold text-slate-900">{property.bathrooms}</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Car className="w-5 h-5 text-amber-600" />
              <div>
                <div className="text-xs text-slate-500">Vagas</div>
                <div className="font-bold text-slate-900">{property.parkingSpaces}</div>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
            <h2 className="text-lg font-bold text-slate-900">Sobre este imóvel</h2>
            <p className="text-slate-600 leading-relaxed whitespace-pre-line">
              {property.description}
            </p>
          </div>

          {property.amenities.length > 0 && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
              <h2 className="text-lg font-bold text-slate-900">
                Comodidades e Diferenciais
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {property.amenities.map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-2 text-sm text-slate-700"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    {item}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Localização no Google Maps */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
            <h2 className="text-lg font-bold text-slate-900">
              Localização no Mapa — {property.city}/PE
            </h2>
            <div className="h-80">
              <PropertyMap
                properties={[property]}
                selectedId={property.id}
                onSelect={() => {}}
                singlePropertyMode
              />
            </div>
          </div>
        </div>

        {/* Coluna Lateral: Preço e Agendamento */}
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm sticky top-24 space-y-5">
            <div>
              <span className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                {property.purpose === "BUY" ? "Valor de Venda" : "Aluguel Mensal"}
              </span>
              <div className="text-3xl font-bold text-slate-900 mt-1">
                {formatCurrency(property.price)}
              </div>
              <div className="mt-3 space-y-1 text-sm text-slate-600 border-t border-slate-100 pt-3">
                <div className="flex justify-between">
                  <span>Condomínio</span>
                  <span className="font-medium text-slate-900">
                    {property.condoFee > 0 ? formatCurrency(property.condoFee) : "Isento"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>IPTU (mensal)</span>
                  <span className="font-medium text-slate-900">
                    {property.iptu > 0 ? formatCurrency(property.iptu) : "Consulte"}
                  </span>
                </div>
              </div>
            </div>

            {visitSent ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                Solicitação de visita registrada para o imóvel{" "}
                <strong>{property.code}</strong>! Um corretor da LIA Imobi entrará em contato.
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setVisitError("");
                  const res = await fetch("/api/visits", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      propertyId: property.id,
                      preferredDate: visitDate,
                      clientPhone: visitPhone,
                      source: "SITE",
                    }),
                  });
                  if (res.status === 401) {
                    window.location.href = "/login";
                    return;
                  }
                  if (res.ok) {
                    setVisitSent(true);
                  } else {
                    const d = await res.json();
                    setVisitError(d.error || "Erro ao agendar.");
                  }
                }}
                className="space-y-3"
              >
                <h3 className="font-semibold text-slate-900 text-sm">
                  Agendar Visita em {property.city}
                </h3>
                {visitError && (
                  <p className="text-xs text-red-600">{visitError}</p>
                )}
                <input
                  type="text"
                  required
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  placeholder="Data e horário (ex: Sábado 10h)"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
                <input
                  type="tel"
                  required
                  value={visitPhone}
                  onChange={(e) => setVisitPhone(e.target.value)}
                  placeholder="WhatsApp (81) 9..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 bg-slate-900 text-white font-semibold rounded-lg hover:bg-slate-800 flex items-center justify-center gap-2 text-sm"
                >
                  <Calendar className="w-4 h-4 text-amber-400" />
                  Solicitar Visita
                </button>
                <a
                  href={`https://wa.me/5581999990001?text=${encodeURIComponent(
                    `Olá! Tenho interesse no imóvel ${property.code} (${property.title}) em ${property.city}/PE.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 flex items-center justify-center gap-2 text-sm"
                >
                  <Phone className="w-4 h-4" />
                  Falar no WhatsApp
                </a>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Sugestões Semelhantes na Mesma Faixa de Preço e Região */}
      {similarProperties.length > 0 && (
        <section className="pt-8 border-t border-slate-200 space-y-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Imóveis semelhantes na mesma faixa de preço e região
            </h2>
            <p className="text-sm text-slate-600">
              Outras oportunidades próximas em Pernambuco para você comparar e agendar uma visita.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {similarProperties.map((sim) => (
              <PropertyCard key={sim.id} property={sim} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
