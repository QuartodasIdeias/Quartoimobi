"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Building2, CheckCircle2, Lock } from "lucide-react";
import { useAuth } from "@/components/AuthContext";

const AMENITY_OPTIONS = [
  "Piscina",
  "Academia",
  "Varanda Gourmet",
  "Portaria 24h",
  "Elevador",
  "Pet Friendly",
  "Churrasqueira",
  "Salão de Festas",
  "Beira-mar",
  "Mobiliado",
];

export default function AnnouncePropertyPage() {
  const { user, loading } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    title: "",
    description: "",
    purpose: "BUY",
    type: "APARTMENT",
    price: "",
    condoFee: "",
    iptu: "",
    area: "",
    bedrooms: "2",
    bathrooms: "2",
    suites: "1",
    parkingSpaces: "1",
    address: "",
    neighborhood: "",
    city: "Recife",
    zipCode: "",
    imageUrl: "",
  });
  const [amenities, setAmenities] = useState<string[]>([]);

  const toggleAmenity = (item: string) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          images: form.imageUrl.trim() ? [form.imageUrl.trim()] : [],
          amenities,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erro ao enviar imóvel.");
        return;
      }
      setCreatedCode(data.property.code);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="max-w-3xl mx-auto p-8 text-sm text-slate-500">Carregando...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center bg-white rounded-2xl border border-slate-200 mt-10 p-8 space-y-4 shadow-sm">
        <Lock className="w-10 h-10 text-amber-600 mx-auto" />
        <h1 className="text-xl font-bold text-slate-900">
          Faça login para anunciar seu imóvel
        </h1>
        <p className="text-sm text-slate-600">
          Para segurança dos proprietários e compradores em Pernambuco, exigimos uma conta autenticada antes de enviar o imóvel para avaliação da nossa equipe.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            href="/login"
            className="px-5 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-semibold"
          >
            Entrar
          </Link>
          <Link
            href="/cadastro"
            className="px-5 py-2.5 border border-slate-300 rounded-lg text-sm font-semibold text-slate-700"
          >
            Criar Conta
          </Link>
        </div>
      </div>
    );
  }

  if (createdCode) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 mt-10 bg-white rounded-2xl border border-emerald-200 shadow-sm text-center space-y-4">
        <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
        <h1 className="text-2xl font-bold text-slate-900">
          Imóvel Enviado para Aprovação!
        </h1>
        <p className="text-sm text-slate-600">
          Seu anúncio foi registrado com o código{" "}
          <strong className="font-mono text-slate-900">{createdCode}</strong> e já está na fila de moderação da Área Administrativa da LIA Imobi.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            href="/perfil"
            className="px-5 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-semibold"
          >
            Acompanhar no Perfil
          </Link>
          <button
            type="button"
            onClick={() => {
              setCreatedCode(null);
              setForm({
                ...form,
                title: "",
                description: "",
                address: "",
                neighborhood: "",
              });
            }}
            className="px-5 py-2.5 border border-slate-300 rounded-lg text-sm font-semibold"
          >
            Enviar Outro
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Building2 className="w-6 h-6 text-amber-600" />
          Anuncie seu Imóvel pela LIA Imobi
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Quer vender ou alugar em Recife, Olinda, Paulista, Igarassu ou Abreu e Lima? Preencha os dados abaixo e nossa equipe aprovará a publicação.
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-sm"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Finalidade *
            </label>
            <select
              value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
            >
              <option value="BUY">Vender</option>
              <option value="RENT">Alugar</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tipo de Imóvel *
            </label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
            >
              <option value="APARTMENT">Apartamento</option>
              <option value="HOUSE">Casa</option>
              <option value="PENTHOUSE">Cobertura</option>
              <option value="COMMERCIAL">Comercial</option>
              <option value="LAND">Terreno / Lote</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Título do Anúncio *
          </label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Ex: Apartamento 3 quartos próximo à orla de Casa Caiada"
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Descrição Detalhada *
          </label>
          <textarea
            required
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Descreva diferenciais, posição solar, acabamentos e proximidades..."
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Cidade (PE) *
            </label>
            <select
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
            >
              <option value="Recife">Recife</option>
              <option value="Olinda">Olinda</option>
              <option value="Paulista">Paulista</option>
              <option value="Igarassu">Igarassu</option>
              <option value="Abreu e Lima">Abreu e Lima</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Bairro *
            </label>
            <input
              type="text"
              required
              value={form.neighborhood}
              onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
              placeholder="Ex: Boa Viagem, Janga, Centro..."
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              CEP
            </label>
            <input
              type="text"
              value={form.zipCode}
              onChange={(e) => setForm({ ...form, zipCode: e.target.value })}
              placeholder="50000-000"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Endereço Completo (Rua/Av. e Número) *
          </label>
          <input
            type="text"
            required
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Ex: Avenida Boa Viagem, 1500"
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Valor (R$) *
            </label>
            <input
              type="number"
              required
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              placeholder="450000"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Condomínio (R$)
            </label>
            <input
              type="number"
              value={form.condoFee}
              onChange={(e) => setForm({ ...form, condoFee: e.target.value })}
              placeholder="500"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              IPTU mensal (R$)
            </label>
            <input
              type="number"
              value={form.iptu}
              onChange={(e) => setForm({ ...form, iptu: e.target.value })}
              placeholder="150"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Área (m²) *
            </label>
            <input
              type="number"
              required
              value={form.area}
              onChange={(e) => setForm({ ...form, area: e.target.value })}
              placeholder="85"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Quartos
            </label>
            <input
              type="number"
              value={form.bedrooms}
              onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Suítes
            </label>
            <input
              type="number"
              value={form.suites}
              onChange={(e) => setForm({ ...form, suites: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Banheiros
            </label>
            <input
              type="number"
              value={form.bathrooms}
              onChange={(e) => setForm({ ...form, bathrooms: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Vagas
            </label>
            <input
              type="number"
              value={form.parkingSpaces}
              onChange={(e) => setForm({ ...form, parkingSpaces: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            URL da Foto Principal (opcional)
          </label>
          <input
            type="url"
            value={form.imageUrl}
            onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            placeholder="https://images.unsplash.com/..."
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-2">
            Comodidades
          </label>
          <div className="flex flex-wrap gap-2">
            {AMENITY_OPTIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => toggleAmenity(item)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  amenities.includes(item)
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 bg-slate-900 text-white rounded-xl font-semibold hover:bg-slate-800 text-sm disabled:opacity-60"
        >
          {submitting ? "Enviando imóvel..." : "Enviar Imóvel para Avaliação"}
        </button>
      </form>
    </div>
  );
}
