"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Building2,
  Newspaper,
  Users,
  Layers,
  CheckCircle2,
  XCircle,
  Trash2,
  RefreshCw,
  Plus,
  Lock,
  Trophy,
  Headphones,
  Upload,
  Eye,
  X,
  MapPin,
  Phone,
  Calendar,
} from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import {
  PERMISSION_CATALOG,
  PermissionKey,
  getPermissionLabel,
} from "@/lib/permissions";
import {
  PropertyDTO,
  PROPERTY_TYPE_LABELS,
  formatCurrency,
} from "@/types/property";

interface RoleDTO {
  id: string;
  name: string;
  slug: string;
  level: number;
  description: string | null;
  permissions: PermissionKey[];
  isSystem: boolean;
  _count?: { users: number };
}

interface AdminUserDTO {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  twoFactorEnabled: boolean;
  role: { id: string; name: string; level: number; slug: string };
}

interface VisitDTO {
  id: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  preferredDate: string;
  notes: string | null;
  source: string;
  status: string;
  createdAt: string;
  property: {
    id: string;
    code: string;
    title: string;
    city: string;
    neighborhood: string;
  };
  assignedTo: { id: string; name: string; email: string } | null;
}

interface RankingItem {
  id: string;
  name: string;
  email: string;
  roleName: string;
  roleLevel: number;
  completedVisits: number;
  activeVisits: number;
  approvedProperties: number;
  score: number;
}

interface BlogPostDTO {
  id: string;
  title: string;
  summary: string;
  imageUrl: string | null;
  sourceName: string;
  category: string;
}

type AdminTab =
  | "visits"
  | "ranking"
  | "properties"
  | "blog"
  | "users"
  | "roles";

export default function AdminDashboardPage() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState<AdminTab>("properties");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [properties, setProperties] = useState<PropertyDTO[]>([]);
  const [reviewingProp, setReviewingProp] = useState<PropertyDTO | null>(null);
  const [roles, setRoles] = useState<RoleDTO[]>([]);
  const [users, setUsers] = useState<AdminUserDTO[]>([]);
  const [visits, setVisits] = useState<VisitDTO[]>([]);
  const [ranking, setRanking] = useState<RankingItem[]>([]);
  const [blogPosts, setBlogPosts] = useState<BlogPostDTO[]>([]);

  const [scraping, setScraping] = useState(false);
  const [scrapeDetails, setScrapeDetails] = useState<
    { source: string; found: number; status: string }[]
  >([]);

  // Novo cargo hierárquico
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleLevel, setNewRoleLevel] = useState("5");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [newRolePerms, setNewRolePerms] = useState<PermissionKey[]>([
    "admin:access",
  ]);

  // Nova matéria manual com upload de foto
  const [blogForm, setBlogForm] = useState({
    title: "",
    summary: "",
    sourceName: "",
    sourceUrl: "",
    category: "Mercado Imobiliário",
    imageUrl: "",
  });

  const perms = user?.role.permissions || [];
  const hasAdmin = perms.includes("admin:access");

  const loadAll = useCallback(async () => {
    if (!hasAdmin) return;

    if (perms.includes("properties:view_all")) {
      fetch("/api/properties?status=ALL")
        .then((r) => r.json())
        .then((d) => setProperties(d.properties || []))
        .catch(() => {});
    }

    fetch("/api/visits")
      .then((r) => r.json())
      .then((d) => setVisits(d.visits || []))
      .catch(() => {});

    fetch("/api/admin/ranking")
      .then((r) => r.json())
      .then((d) => setRanking(d.ranking || []))
      .catch(() => {});

    fetch("/api/blog")
      .then((r) => r.json())
      .then((d) => setBlogPosts(d.posts || []))
      .catch(() => {});

    fetch("/api/admin/roles")
      .then((r) => r.json())
      .then((d) => setRoles(d.roles || []))
      .catch(() => {});

    if (perms.includes("users:view") || perms.includes("users:manage")) {
      fetch("/api/admin/users")
        .then((r) => r.json())
        .then((d) => setUsers(d.users || []))
        .catch(() => {});
    }
  }, [hasAdmin, perms]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const notify = (msg: string, isError = false) => {
    if (isError) {
      setErrorMsg(msg);
      setFeedback(null);
    } else {
      setFeedback(msg);
      setErrorMsg(null);
    }
  };

  const handleFileUpload = (
    file: File,
    onResult: (dataUrl: string) => void
  ) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onResult(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePropertyStatus = async (
    id: string,
    status: "APPROVED" | "REJECTED"
  ) => {
    const res = await fetch(`/api/properties/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify(
        `Imóvel ${status === "APPROVED" ? "aprovado" : "rejeitado"} com sucesso.`
      );
      setReviewingProp(null);
      loadAll();
    } else {
      const d = await res.json();
      notify(d.error || "Erro ao atualizar imóvel.", true);
    }
  };

  const handleDeleteProperty = async (id: string) => {
    const res = await fetch(`/api/properties/${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Imóvel removido.");
      setReviewingProp(null);
      loadAll();
    } else {
      const d = await res.json();
      notify(d.error || "Sem permissão para excluir.", true);
    }
  };

  const handleVisitAction = async (
    visitId: string,
    payload: { assume?: boolean; status?: string }
  ) => {
    const res = await fetch(`/api/visits/${visitId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      notify("Atendimento atualizado com sucesso!");
      loadAll();
    } else {
      const d = await res.json();
      notify(d.error || "Erro ao atualizar atendimento.", true);
    }
  };

  const handleRunScraper = async () => {
    setScraping(true);
    setScrapeDetails([]);
    try {
      const res = await fetch("/api/blog/scrape", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setScrapeDetails(data.details || []);
        notify(
          `Scraper finalizado: ${data.added} novas notícias adicionadas de ${data.sourcesChecked} fontes de PE.`
        );
        loadAll();
      } else {
        notify(data.error || "Erro ao executar scraper.", true);
      }
    } finally {
      setScraping(false);
    }
  };

  const handleCreateBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/blog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(blogForm),
    });
    const data = await res.json();
    if (res.ok) {
      notify("Matéria publicada no Blog com sucesso!");
      setBlogForm({
        title: "",
        summary: "",
        sourceName: "",
        sourceUrl: "",
        category: "Mercado Imobiliário",
        imageUrl: "",
      });
      loadAll();
    } else {
      notify(data.error || "Erro ao publicar.", true);
    }
  };

  const handleUpdatePostPhoto = async (postId: string, imageUrl: string) => {
    const res = await fetch(`/api/blog/${postId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageUrl }),
    });
    if (res.ok) {
      notify("Foto da notícia atualizada!");
      loadAll();
    } else {
      notify("Erro ao atualizar foto da notícia.", true);
    }
  };

  const handleChangeUserRole = async (userId: string, roleId: string) => {
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roleId }),
    });
    const data = await res.json();
    if (res.ok) {
      notify("Cargo do usuário atualizado.");
      loadAll();
    } else {
      notify(data.error || "Erro ao alterar cargo.", true);
    }
  };

  const toggleNewRolePerm = (perm: PermissionKey) => {
    setNewRolePerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newRoleName,
        level: Number(newRoleLevel),
        description: newRoleDesc,
        permissions: newRolePerms,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      notify(`Cargo "${data.role.name}" (Nível ${data.role.level}) criado!`);
      setNewRoleName("");
      setNewRoleDesc("");
      setNewRolePerms(["admin:access"]);
      loadAll();
    } else {
      notify(data.error || "Erro ao criar cargo.", true);
    }
  };

  const handleDeleteRole = async (roleId: string) => {
    const res = await fetch(`/api/admin/roles/${roleId}`, { method: "DELETE" });
    const data = await res.json();
    if (res.ok) {
      notify("Cargo removido.");
      loadAll();
    } else {
      notify(data.error || "Não foi possível excluir cargo.", true);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-8 text-sm text-slate-500">
        Carregando...
      </div>
    );
  }

  if (!user || !hasAdmin) {
    return (
      <div className="max-w-lg mx-auto mt-14 bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
        <Lock className="w-10 h-10 text-red-500 mx-auto" />
        <h1 className="text-xl font-bold text-slate-900">
          Área Administrativa Restrita
        </h1>
        <p className="text-sm text-slate-600">
          Sua conta atual não possui privilégio administrativo. Entre com{" "}
          <code className="font-mono">contateste@gmail.com</code> para testar.
        </p>
        <Link
          href="/login"
          className="inline-block px-5 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-semibold"
        >
          Fazer Login
        </Link>
      </div>
    );
  }

  const pendingPropsCount = properties.filter((p) => p.status === "PENDING").length;
  const pendingVisitsCount = visits.filter((v) => v.status === "PENDING").length;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header Admin Amigável */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            {user.role.name} • Nível {user.role.level}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold">
            Central da Equipe — LIA Imobi
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Gerencie imóveis, atendimentos de clientes, produtividade da equipe, blog e cargos.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
          <div className="bg-white/10 px-3 py-2.5 rounded-xl">
            <div className="text-lg font-bold">{properties.length}</div>
            <div className="text-[11px] text-slate-300">Imóveis</div>
          </div>
          <div className="bg-amber-500/20 px-3 py-2.5 rounded-xl border border-amber-400/30">
            <div className="text-lg font-bold text-amber-300">
              {pendingPropsCount}
            </div>
            <div className="text-[11px] text-amber-200">Pendentes</div>
          </div>
          <div className="bg-emerald-500/20 px-3 py-2.5 rounded-xl border border-emerald-400/30">
            <div className="text-lg font-bold text-emerald-300">
              {visits.length}
            </div>
            <div className="text-[11px] text-emerald-200">Atendimentos</div>
          </div>
          <div className="bg-white/10 px-3 py-2.5 rounded-xl">
            <div className="text-lg font-bold">{roles.length}</div>
            <div className="text-[11px] text-slate-300">Cargos</div>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
          {errorMsg}
        </div>
      )}

      {/* Navegação de Abas */}
      <div className="flex gap-2 overflow-x-auto pb-2 border-b border-slate-200">
        {[
          {
            id: "properties",
            label: `Imóveis (${pendingPropsCount} pend.)`,
            icon: Building2,
          },
          {
            id: "visits",
            label: `Atendimentos (${pendingVisitsCount} novos)`,
            icon: Headphones,
          },
          { id: "ranking", label: "Ranking Produtividade", icon: Trophy },
          { id: "blog", label: "Blog & Fotos PE", icon: Newspaper },
          { id: "users", label: "Equipe & Clientes", icon: Users },
          { id: "roles", label: "Cargos & Privilégios", icon: Layers },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as AdminTab)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold shrink-0 transition-colors ${
                tab === item.id
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* ABA 1: IMÓVEIS (CLICÁVEL PARA AVALIAÇÃO) */}
      {tab === "properties" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900">
                Catálogo e Fila de Avaliação
              </h2>
              <p className="text-xs text-slate-500">
                Clique em qualquer imóvel (especialmente os pendentes) para abrir a ficha completa e avaliar.
              </p>
            </div>
            <Link
              href="/anunciar"
              className="text-xs font-semibold text-amber-700 hover:underline shrink-0"
            >
              + Cadastrar Imóvel
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {properties.map((p) => (
              <div
                key={p.id}
                onClick={() => setReviewingProp(p)}
                className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-amber-50/40 cursor-pointer transition-colors"
              >
                <div className="flex items-start gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      p.images[0] ||
                      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=200&q=80"
                    }
                    alt={p.title}
                    className="w-16 h-16 rounded-xl object-cover shrink-0 bg-slate-100"
                  />
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded">
                        {p.code}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          p.status === "APPROVED"
                            ? "bg-emerald-100 text-emerald-800"
                            : p.status === "PENDING"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {p.status === "APPROVED"
                          ? "Aprovado"
                          : p.status === "PENDING"
                          ? "Pendente de Avaliação"
                          : "Recusado"}
                      </span>
                      <span className="text-xs text-slate-500">
                        {p.city}/PE • {formatCurrency(p.price)}
                      </span>
                    </div>
                    <div className="font-semibold text-slate-900 text-sm">
                      {p.title}
                    </div>
                    <div className="text-xs text-slate-500">
                      {p.address}, {p.neighborhood}
                    </div>
                  </div>
                </div>

                <div
                  className="flex items-center gap-2 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setReviewingProp(p)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
                  >
                    <Eye className="w-3.5 h-3.5" /> Avaliar
                  </button>
                  {perms.includes("properties:approve") &&
                    p.status !== "APPROVED" && (
                      <button
                        type="button"
                        onClick={() => handlePropertyStatus(p.id, "APPROVED")}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Aprovar
                      </button>
                    )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA 2: ÁREA DOS FUNCIONÁRIOS (ATENDIMENTOS) */}
      {tab === "visits" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h2 className="font-bold text-slate-900">
              Área dos Funcionários — Atendimentos e Visitas do Site
            </h2>
            <p className="text-xs text-slate-500">
              Solicitações direcionadas pelo site e pelo Chatbot LIA. Assuma um atendimento para iniciar e pontuar no ranking!
            </p>
          </div>
          {visits.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Nenhum atendimento registrado até o momento.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {visits.map((v) => (
                <div
                  key={v.id}
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          v.status === "COMPLETED"
                            ? "bg-emerald-100 text-emerald-800"
                            : v.status === "IN_PROGRESS"
                            ? "bg-blue-100 text-blue-800"
                            : v.status === "CANCELLED"
                            ? "bg-red-100 text-red-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {v.status === "COMPLETED"
                          ? "Concluída"
                          : v.status === "IN_PROGRESS"
                          ? "Em Atendimento"
                          : v.status === "CANCELLED"
                          ? "Cancelada"
                          : "Aguardando Corretor"}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold">
                        Origem: {v.source === "CHATBOT" ? "Chatbot LIA" : "Site"}
                      </span>
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> {v.preferredDate}
                      </span>
                    </div>
                    <div className="font-bold text-sm text-slate-900">
                      Cliente: {v.clientName} •{" "}
                      <span className="font-normal text-slate-600">
                        {v.clientPhone} ({v.clientEmail})
                      </span>
                    </div>
                    <div className="text-xs text-slate-600">
                      Imóvel: <strong>{v.property.code}</strong> — {v.property.title} ({v.property.neighborhood}, {v.property.city}/PE)
                    </div>
                    {v.assignedTo && (
                      <div className="text-xs text-emerald-700 font-medium">
                        Responsável: {v.assignedTo.name}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!v.assignedTo && v.status === "PENDING" && (
                      <button
                        type="button"
                        onClick={() =>
                          handleVisitAction(v.id, { assume: true })
                        }
                        className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                      >
                        Assumir Atendimento
                      </button>
                    )}
                    {v.status !== "COMPLETED" && (
                      <button
                        type="button"
                        onClick={() =>
                          handleVisitAction(v.id, { status: "COMPLETED" })
                        }
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                      >
                        Concluir Visita
                      </button>
                    )}
                    <a
                      href={`https://wa.me/55${v.clientPhone.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
                    >
                      <Phone className="w-3.5 h-3.5" /> WhatsApp
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ABA 3: RANKING DE PRODUTIVIDADE */}
      {tab === "ranking" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              Ranking de Produtividade da Equipe
            </h2>
            <p className="text-xs text-slate-500">
              Pontuação calculada por visitas concluídas (30 pts), imóveis aprovados (15 pts) e atendimentos em andamento (10 pts).
            </p>
          </div>
          <div className="space-y-3">
            {ranking.map((emp, idx) => (
              <div
                key={emp.id}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  idx === 0
                    ? "border-amber-300 bg-amber-50/50"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${
                      idx === 0
                        ? "bg-amber-500 text-white"
                        : idx === 1
                        ? "bg-slate-400 text-white"
                        : idx === 2
                        ? "bg-amber-700 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    #{idx + 1}
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 text-sm">
                      {emp.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {emp.roleName} (Nível {emp.roleLevel})
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <div>
                    <span className="text-slate-500">Visitas Concluídas: </span>
                    <strong className="text-emerald-700">
                      {emp.completedVisits}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Em Atendimento: </span>
                    <strong className="text-blue-700">{emp.activeVisits}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Imóveis: </span>
                    <strong className="text-slate-900">
                      {emp.approvedProperties}
                    </strong>
                  </div>
                  <div className="px-3 py-1 rounded-full bg-slate-900 text-amber-300 font-bold">
                    {emp.score} pts
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA 4: BLOG & UPLOAD DE FOTOS */}
      {tab === "blog" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-lg font-bold text-slate-900">
                Scraper Automático de Pernambuco
              </h2>
              <p className="text-sm text-slate-600">
                Coleta notícias recentes sobre o mercado imobiliário e lançamentos em portais e construtoras de PE.
              </p>
              <button
                type="button"
                onClick={handleRunScraper}
                disabled={scraping || !perms.includes("blog:scrape")}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-4 h-4 ${scraping ? "animate-spin" : ""}`}
                />
                {scraping ? "Executando coleta..." : "Executar Scraper PE Agora"}
              </button>

              {scrapeDetails.length > 0 && (
                <div className="mt-4 border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs">
                  {scrapeDetails.map((d) => (
                    <div key={d.source} className="p-3 flex justify-between">
                      <span className="font-semibold text-slate-800">
                        {d.source}
                      </span>
                      <span className="text-slate-600">
                        {d.found} itens • {d.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={handleCreateBlog}
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3"
            >
              <h2 className="text-lg font-bold text-slate-900">
                Publicar Matéria com Foto
              </h2>
              <input
                type="text"
                required
                placeholder="Título da matéria"
                value={blogForm.title}
                onChange={(e) =>
                  setBlogForm({ ...blogForm, title: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              />
              <textarea
                required
                rows={2}
                placeholder="Resumo da notícia"
                value={blogForm.summary}
                onChange={(e) =>
                  setBlogForm({ ...blogForm, summary: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Fonte (ex: Rio Ave)"
                  value={blogForm.sourceName}
                  onChange={(e) =>
                    setBlogForm({ ...blogForm, sourceName: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
                <select
                  value={blogForm.category}
                  onChange={(e) =>
                    setBlogForm({ ...blogForm, category: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                >
                  <option value="Mercado Imobiliário">Mercado Imobiliário</option>
                  <option value="Construtoras PE">Construtoras PE</option>
                  <option value="Infraestrutura PE">Infraestrutura PE</option>
                </select>
              </div>
              <input
                type="url"
                required
                placeholder="URL da fonte original (https://...)"
                value={blogForm.sourceUrl}
                onChange={(e) =>
                  setBlogForm({ ...blogForm, sourceUrl: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              />

              {/* Área de Upload de Foto */}
              <div className="p-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 space-y-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <Upload className="w-4 h-4 text-amber-600" />
                  Fazer upload da foto da notícia (ou colar URL abaixo)
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleFileUpload(file, (url) =>
                          setBlogForm((prev) => ({ ...prev, imageUrl: url }))
                        );
                      }
                    }}
                  />
                </label>
                <input
                  type="text"
                  placeholder="Ou cole a URL da imagem (https://...)"
                  value={blogForm.imageUrl.startsWith("data:") ? "Imagem carregada via upload" : blogForm.imageUrl}
                  onChange={(e) =>
                    setBlogForm({ ...blogForm, imageUrl: e.target.value })
                  }
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={!perms.includes("blog:manage")}
                className="px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-semibold hover:bg-amber-700 disabled:opacity-50"
              >
                Publicar no Blog
              </button>
            </form>
          </div>

          {/* Lista de matérias existentes com upload rápido de foto */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h3 className="font-bold text-slate-900">
              Gerenciar Fotos das Notícias Publicadas ({blogPosts.length})
            </h3>
            <div className="divide-y divide-slate-100">
              {blogPosts.map((post) => (
                <div
                  key={post.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        post.imageUrl ||
                        "https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=200&q=80"
                      }
                      alt={post.title}
                      className="w-14 h-14 rounded-lg object-cover shrink-0 bg-slate-100"
                    />
                    <div>
                      <div className="font-semibold text-sm text-slate-900 line-clamp-1">
                        {post.title}
                      </div>
                      <div className="text-xs text-slate-500">
                        {post.category} • {post.sourceName}
                      </div>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5 text-amber-600" />
                    Alterar Foto
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handleFileUpload(file, (url) =>
                            handleUpdatePostPhoto(post.id, url)
                          );
                        }
                      }}
                    />
                  </label>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ABA 5: USUÁRIOS */}
      {tab === "users" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h2 className="font-bold text-slate-900">
              Equipe e Clientes Cadastrados
            </h2>
            <p className="text-xs text-slate-500">
              Você só pode alterar o cargo de usuários em níveis abaixo do seu (Nível {">"} {user.role.level}).
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {users.map((u) => {
              const canEditThisUser =
                perms.includes("users:manage") &&
                u.id !== user.id &&
                user.role.level < u.role.level;

              return (
                <div
                  key={u.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold text-sm text-slate-900">
                      {u.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {u.email} • 2FA: {u.twoFactorEnabled ? "Ativo" : "Inativo"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold bg-slate-100 px-2.5 py-1 rounded-full">
                      Nível {u.role.level}
                    </span>
                    <select
                      disabled={!canEditThisUser}
                      value={u.role.id}
                      onChange={(e) => handleChangeUserRole(u.id, e.target.value)}
                      className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-medium bg-white disabled:opacity-60"
                    >
                      {roles.map((r) => (
                        <option
                          key={r.id}
                          value={r.id}
                          disabled={r.level <= user.role.level}
                        >
                          {r.name} (Nível {r.level})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ABA 6: HIERARQUIA E PRIVILÉGIOS (TRADUZIDOS PARA PORTUGUÊS AMIGÁVEL) */}
      {tab === "roles" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              Estrutura Hierárquica Atual
            </h2>
            <div className="space-y-3">
              {roles.map((r) => {
                const canDelete =
                  perms.includes("roles:manage") &&
                  !r.isSystem &&
                  user.role.level < r.level;
                return (
                  <div
                    key={r.id}
                    className="p-4 rounded-xl border border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-900 text-white">
                          Nível {r.level}
                        </span>
                        <h3 className="font-bold text-slate-900">{r.name}</h3>
                        {r.isSystem && (
                          <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-500">
                            Padrão
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-500">
                          {r._count?.users ?? 0} pessoas
                        </span>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRole(r.id)}
                            className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg"
                            title="Excluir cargo"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    {r.description && (
                      <p className="text-xs text-slate-600">{r.description}</p>
                    )}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {r.permissions.length === 0 ? (
                        <span className="text-xs text-slate-400">
                          Acesso apenas de cliente (sem permissões administrativas)
                        </span>
                      ) : (
                        r.permissions.map((perm) => (
                          <span
                            key={perm}
                            className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium"
                          >
                            {getPermissionLabel(perm)}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={handleCreateRole}
            className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit"
          >
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Plus className="w-5 h-5 text-amber-600" />
              Criar Novo Cargo Hierárquico
            </h2>
            <p className="text-xs text-slate-500">
              Escolha o nome, o nível hierárquico (maior que {user.role.level}) e marque o que este cargo poderá fazer no sistema.
            </p>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome do Cargo *
                </label>
                <input
                  type="text"
                  required
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  placeholder="Ex: Analista de Captação"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nível *
                </label>
                <input
                  type="number"
                  required
                  min={user.role.level + 1}
                  value={newRoleLevel}
                  onChange={(e) => setNewRoleLevel(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Descrição
              </label>
              <input
                type="text"
                value={newRoleDesc}
                onChange={(e) => setNewRoleDesc(e.target.value)}
                placeholder="Responsabilidades deste cargo..."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                O que este cargo pode fazer?
              </label>
              <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                {PERMISSION_CATALOG.map((p) => (
                  <label
                    key={p.key}
                    className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={newRolePerms.includes(p.key)}
                      onChange={() => toggleNewRolePerm(p.key)}
                      className="mt-0.5"
                    />
                    <div className="text-xs">
                      <div className="font-semibold text-slate-900">
                        {p.label}
                      </div>
                      <div className="text-slate-500">{p.description}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={!perms.includes("roles:manage")}
              className="w-full py-2.5 bg-slate-900 text-white rounded-xl font-semibold text-sm hover:bg-slate-800 disabled:opacity-50"
            >
              Cadastrar Cargo e Privilégios
            </button>
          </form>
        </div>
      )}

      {/* MODAL DE AVALIAÇÃO COMPLETA DO IMÓVEL */}
      {reviewingProp && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <div>
                <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded">
                  {reviewingProp.code}
                </span>
                <h2 className="text-lg font-bold text-slate-900 mt-1">
                  Avaliação do Imóvel
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReviewingProp(null)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {reviewingProp.images.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {reviewingProp.images.slice(0, 4).map((img, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={i}
                      src={img}
                      alt=""
                      className="w-full h-40 object-cover rounded-xl bg-slate-100"
                    />
                  ))}
                </div>
              )}

              <div>
                <div className="text-xl font-bold text-slate-900">
                  {reviewingProp.title}
                </div>
                <div className="text-sm text-slate-600 flex items-center gap-1 mt-1">
                  <MapPin className="w-4 h-4 text-amber-600" />
                  {reviewingProp.address} — {reviewingProp.neighborhood},{" "}
                  {reviewingProp.city}/PE
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl text-xs">
                <div>
                  <span className="text-slate-500">Valor</span>
                  <div className="font-bold text-slate-900 text-sm">
                    {formatCurrency(reviewingProp.price)}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Tipo</span>
                  <div className="font-bold text-slate-900 text-sm">
                    {PROPERTY_TYPE_LABELS[reviewingProp.type] ||
                      reviewingProp.type}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Área</span>
                  <div className="font-bold text-slate-900 text-sm">
                    {reviewingProp.area} m²
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Quartos / Vagas</span>
                  <div className="font-bold text-slate-900 text-sm">
                    {reviewingProp.bedrooms} qts • {reviewingProp.parkingSpaces} vg
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Descrição enviada
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {reviewingProp.description}
                </p>
              </div>

              {reviewingProp.owner && (
                <div className="p-3 rounded-xl border border-slate-200 text-xs text-slate-600">
                  <strong>Proprietário / Responsável:</strong>{" "}
                  {reviewingProp.owner.name} ({reviewingProp.owner.email})
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
                <Link
                  href={`/imoveis/${reviewingProp.id}`}
                  target="_blank"
                  className="text-xs font-semibold text-amber-700 hover:underline"
                >
                  Abrir página completa ↗
                </Link>
                <div className="flex items-center gap-2">
                  {perms.includes("properties:delete") && (
                    <button
                      type="button"
                      onClick={() => handleDeleteProperty(reviewingProp.id)}
                      className="px-3 py-2 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Excluir
                    </button>
                  )}
                  {perms.includes("properties:approve") && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          handlePropertyStatus(reviewingProp.id, "REJECTED")
                        }
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-amber-100 text-amber-900 text-xs font-semibold hover:bg-amber-200"
                      >
                        <XCircle className="w-4 h-4" /> Rejeitar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handlePropertyStatus(reviewingProp.id, "APPROVED")
                        }
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Aprovar e Publicar
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
