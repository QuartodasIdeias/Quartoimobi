"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MapPin, ExternalLink } from "lucide-react";
import {
  PropertyDTO,
  formatCompactPrice,
  formatCurrency,
} from "@/types/property";

interface PropertyMapProps {
  properties: PropertyDTO[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  singlePropertyMode?: boolean;
}

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    google?: any;
  }
}

export function PropertyMap({
  properties,
  selectedId,
  onSelect,
  singlePropertyMode = false,
}: PropertyMapProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const mapContainerRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapInstanceRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const markersRef = useRef<any[]>([]);
  const [googleLoaded, setGoogleLoaded] = useState(false);

  const selectedProperty =
    properties.find((p) => p.id === selectedId) ||
    (singlePropertyMode ? properties[0] : null);

  // Carrega Google Maps API se a chave existir
  useEffect(() => {
    if (!apiKey) return;

    if (window.google?.maps) {
      setGoogleLoaded(true);
      return;
    }

    const existing = document.getElementById("google-maps-script");
    if (existing) {
      existing.addEventListener("load", () => setGoogleLoaded(true));
      return;
    }

    const script = document.createElement("script");
    script.id = "google-maps-script";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onload = () => setGoogleLoaded(true);
    document.head.appendChild(script);
  }, [apiKey]);

  // Renderiza mapa do Google Maps quando carregado
  useEffect(() => {
    if (!apiKey || !googleLoaded || !mapContainerRef.current || !window.google?.maps) {
      return;
    }

    const center =
      properties.length > 0
        ? { lat: properties[0].latitude, lng: properties[0].longitude }
        : { lat: -8.0476, lng: -34.877 };

    if (!mapInstanceRef.current) {
      mapInstanceRef.current = new window.google.maps.Map(
        mapContainerRef.current,
        {
          center,
          zoom: singlePropertyMode ? 15 : 11,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        }
      );
    }

    // Limpa marcadores anteriores
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    const bounds = new window.google.maps.LatLngBounds();

    properties.forEach((prop) => {
      const pos = { lat: prop.latitude, lng: prop.longitude };
      bounds.extend(pos);

      const isSelected = prop.id === selectedId;
      const marker = new window.google.maps.Marker({
        position: pos,
        map: mapInstanceRef.current,
        title: `${prop.title} — ${formatCurrency(prop.price)}`,
        label: {
          text: formatCompactPrice(prop.price),
          color: "#ffffff",
          fontSize: "11px",
          fontWeight: "bold",
        },
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: isSelected ? 20 : 16,
          fillColor: isSelected ? "#d97706" : "#0f172a",
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 2,
        },
      });

      marker.addListener("click", () => {
        onSelect(prop.id);
      });

      markersRef.current.push(marker);
    });

    if (!singlePropertyMode && properties.length > 1) {
      mapInstanceRef.current.fitBounds(bounds);
    }
  }, [apiKey, googleLoaded, properties, selectedId, singlePropertyMode, onSelect]);

  // Se houver Google Maps API Key configurada
  if (apiKey) {
    return (
      <div className="relative w-full h-full min-h-[360px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
        <div ref={mapContainerRef} className="w-full h-full min-h-[360px]" />
        {selectedProperty && !singlePropertyMode && (
          <MapFloatingPreview property={selectedProperty} />
        )}
      </div>
    );
  }

  // Fallback Interativo de Pernambuco (Recife -> Igarassu) quando sem chave Google Maps
  // Bounding box da RMR Norte + Recife: lat [-8.16, -7.80], lng [-34.96, -34.80]
  const minLat = -8.15;
  const maxLat = -7.81;
  const minLng = -34.95;
  const maxLng = -34.81;

  const project = (lat: number, lng: number) => {
    const x = ((lng - minLng) / (maxLng - minLng)) * 100;
    const y = ((maxLat - lat) / (maxLat - minLat)) * 100;
    return {
      x: Math.max(8, Math.min(92, x)),
      y: Math.max(8, Math.min(92, y)),
    };
  };

  const cityHubs = [
    { name: "Igarassu", lat: -7.8342, lng: -34.9061 },
    { name: "Abreu e Lima", lat: -7.9082, lng: -34.9019 },
    { name: "Paulista", lat: -7.9408, lng: -34.8731 },
    { name: "Olinda", lat: -7.9986, lng: -34.8459 },
    { name: "Recife", lat: -8.055, lng: -34.895 },
  ];

  const embedLat = selectedProperty?.latitude ?? -8.01;
  const embedLng = selectedProperty?.longitude ?? -34.88;

  return (
    <div className="relative w-full h-full min-h-[380px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 select-none">
      {/* Mapa de fundo real via Google Maps Embed público ou grade regional */}
      <iframe
        title="Mapa de Pernambuco"
        className="w-full h-full min-h-[380px] opacity-85 pointer-events-none"
        src={`https://maps.google.com/maps?q=${embedLat},${embedLng}&z=${
          singlePropertyMode ? 15 : 11
        }&output=embed`}
        loading="lazy"
      />

      {/* Camada interativa de Pins de Preço da LIA Imobi */}
      {!singlePropertyMode && (
        <div className="absolute inset-0 bg-slate-900/5">
          {cityHubs.map((hub) => {
            const pos = project(hub.lat, hub.lng);
            return (
              <div
                key={hub.name}
                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
              >
                <span className="px-2 py-0.5 rounded bg-white/85 backdrop-blur text-[10px] font-bold uppercase tracking-wider text-slate-700 shadow-sm border border-slate-200">
                  {hub.name}
                </span>
              </div>
            );
          })}

          {properties.map((prop) => {
            const pos = project(prop.latitude, prop.longitude);
            const active = prop.id === selectedId;
            return (
              <button
                key={prop.id}
                type="button"
                onClick={() => onSelect(prop.id)}
                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-full text-xs font-bold shadow-md border transition-all cursor-pointer ${
                  active
                    ? "bg-amber-600 text-white border-white scale-110 z-20"
                    : "bg-slate-900 text-white border-white/90 hover:bg-amber-600 z-10"
                }`}
              >
                {formatCompactPrice(prop.price)}
              </button>
            );
          })}
        </div>
      )}

      <div className="absolute top-3 left-3 bg-white/95 backdrop-blur px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm flex items-center gap-2 text-xs text-slate-700">
        <MapPin className="w-3.5 h-3.5 text-amber-600" />
        <span>
          Google Maps • Pernambuco ({properties.length}{" "}
          {properties.length === 1 ? "imóvel" : "imóveis"})
        </span>
      </div>

      {selectedProperty && !singlePropertyMode && (
        <MapFloatingPreview property={selectedProperty} />
      )}
    </div>
  );
}

function MapFloatingPreview({ property }: { property: PropertyDTO }) {
  return (
    <div className="absolute bottom-3 left-3 right-3 sm:left-auto sm:right-3 sm:w-80 bg-white rounded-xl shadow-xl border border-slate-200 p-3 flex gap-3 z-30">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={
          property.images[0] ||
          "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=400&q=80"
        }
        alt={property.title}
        className="w-20 h-20 rounded-lg object-cover shrink-0"
      />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-bold text-slate-900">
          {formatCurrency(property.price)}
          {property.purpose === "RENT" && (
            <span className="text-[11px] font-normal text-slate-500">/mês</span>
          )}
        </div>
        <p className="text-xs font-medium text-slate-800 truncate">
          {property.title}
        </p>
        <p className="text-[11px] text-slate-500 truncate">
          {property.neighborhood}, {property.city}/PE
        </p>
        <Link
          href={`/imoveis/${property.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-800 mt-1"
        >
          Ver detalhes <ExternalLink className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
}
