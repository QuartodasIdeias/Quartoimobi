"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, Building2, CheckCircle2, Clock, XCircle } from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { PropertyDTO, formatCurrency } from "@/types/property";

export default function ProfilePage() {
  const { user, loading, refreshUser } = useAuth();
  const [myProperties, setMyProperties] = useState<PropertyDTO[]>([]);
  const [saving2FA, setSaving2FA] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetch("/api/properties?mine=true")
      .then((r) => r.json())
      .then((d) => setMyProperties(d.properties || []))
      .catch(() => {});
  }, [user]);

  const toggle2FA = async () => {
    if (!user) return;
    setSaving2FA(true);
    try {
      await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ twoFactorEnabled: !user.twoFactorEnabled }),
      });
      await refreshUser();
    } finally {
      setSaving2FA(false);
    }
  };

  if (loading) {
    return <div className="max-w-4xl mx-auto p-8 text-sm text-slate-500">Carregando...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold">Acesse sua conta</h1>
        <Link
          href="/login"
          className="inline-block px-5 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-semibold"
        >
          Ir para Login
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 mb-2">
            {user.role.name} • Nível Hierárquico {user.role.level}
          </span>
          <h1 className="text-2xl font-bold text-slate-900">{user.name}</h1>
          <p className="text-sm text-slate-500">{user.email}</p>
        </div>

        <div className="flex items-center gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <ShieldCheck
            className={`w-6 h-6 ${
              user.twoFactorEnabled ? "text-emerald-600" : "text-slate-400"
            }`}
          />
          <div className="text-xs">
            <div className="font-semibold text-slate-900">
              2FA por E-mail: {user.twoFactorEnabled ? "Ativado" : "Desativado"}
            </div>
            <button
              type="button"
              onClick={toggle2FA}
              disabled={saving2FA}
              className="text-amber-700 font-semibold hover:underline mt-0.5"
            >
              {saving2FA
                ? "Atualizando..."
                : user.twoFactorEnabled
                ? "Desativar 2FA"
                : "Ativar 2FA agora"}
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-amber-600" />
            Meus Imóveis Cadastrados ({myProperties.length})
          </h2>
          <Link
            href="/anunciar"
            className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800"
          >
            + Anunciar Novo Imóvel
          </Link>
        </div>

        {myProperties.length === 0 ? (
          <p className="text-sm text-slate-500">
            Você ainda não enviou nenhum imóvel para venda ou locação.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {myProperties.map((p) => (
              <div
                key={p.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="font-semibold text-slate-900 text-sm">
                    {p.code} — {p.title}
                  </div>
                  <div className="text-xs text-slate-500">
                    {p.address}, {p.neighborhood} - {p.city}/PE •{" "}
                    {formatCurrency(p.price)}
                  </div>
                </div>
                <div>
                  {p.status === "APPROVED" && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Publicado
                    </span>
                  )}
                  {p.status === "PENDING" && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                      <Clock className="w-3.5 h-3.5" /> Aguardando Aprovação
                    </span>
                  )}
                  {p.status === "REJECTED" && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800">
                      <XCircle className="w-3.5 h-3.5" /> Recusado
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
