"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
  Pencil,
  Columns3,
  Clock,
  Send,
  Camera,
  Megaphone,
  Globe,
  Heart,
  MessageCircle,
  Share2,
  UserPlus,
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
  stage: string;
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
  channels?: string[];
}

const KANBAN_STAGES = [
  { key: "MARCACAO", label: "Marcação", color: "bg-slate-100 border-slate-300" },
  { key: "VISITA", label: "Visita", color: "bg-amber-50 border-amber-300" },
  { key: "DOCUMENTACAO", label: "Documentação", color: "bg-blue-50 border-blue-300" },
  { key: "PROCESSAMENTO", label: "Processamento", color: "bg-purple-50 border-purple-300" },
  { key: "ASSINATURA", label: "Assinatura", color: "bg-emerald-50 border-emerald-300" },
] as const;

type AdminTab =
  | "approvals"
  | "properties"
  | "visits"
  | "kanban"
  | "ranking"
  | "blog"
  | "users"
  | "roles";

export default function AdminDashboardPage() {
  const { user, loading } = useAuth();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as AdminTab) || "approvals";

  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [propFilter, setPropFilter] = useState<"ALL" | "APPROVED" | "PENDING" | "REJECTED">("ALL");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [properties, setProperties] = useState<PropertyDTO[]>([]);
  const [reviewingProp, setReviewingProp] = useState<PropertyDTO | null>(null);
  const [editingPropMode, setEditingPropMode] = useState(false);
  const [propEditForm, setPropEditForm] = useState<Record<string, string | boolean | number>>({});

  const [roles, setRoles] = useState<RoleDTO[]>([]);
  const [users, setUsers] = useState<AdminUserDTO[]>([]);
  const [visits, setVisits] = useState<VisitDTO[]>([]);
  const [editingVisit, setEditingVisit] = useState<VisitDTO | null>(null);
  const [visitEditForm, setVisitEditForm] = useState({
    clientName: "",
    clientPhone: "",
    clientEmail: "",
    preferredDate: "",
    notes: "",
    stage: "MARCACAO",
    status: "PENDING",
    assignedToId: "",
  });

  const [ranking, setRanking] = useState<RankingItem[]>([]);
  const [blogPosts, setBlogPosts] = useState<BlogPostDTO[]>([]);
  const [previewChannel, setPreviewChannel] = useState<"SITE" | "INSTAGRAM" | "FACEBOOK">("INSTAGRAM");

  const [scraping, setScraping] = useState(false);
  const [scrapeDetails, setScrapeDetails] = useState<
    { source: string; found: number; status: string }[]
  >([]);

  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleLevel, setNewRoleLevel] = useState("5");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [newRolePerms, setNewRolePerms] = useState<PermissionKey[]>(["admin:access"]);

  const [blogForm, setBlogForm] = useState({
    title: "",
    summary: "",
    sourceName: "LIA Imobi",
    sourceUrl: "",
    category: "Mercado Imobiliário",
    imageUrl: "",
    channels: ["SITE", "INSTAGRAM", "FACEBOOK"] as string[],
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

  const handleFileUpload = (file: File, onResult: (dataUrl: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onResult(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const openPropertyModal = (p: PropertyDTO, startInEdit = false) => {
    setReviewingProp(p);
    setEditingPropMode(startInEdit);
    setPropEditForm({
      title: p.title,
      description: p.description,
      purpose: p.purpose,
      type: p.type,
      price: p.price,
      condoFee: p.condoFee,
      iptu: p.iptu,
      area: p.area,
      bedrooms: p.bedrooms,
      bathrooms: p.bathrooms,
      suites: p.suites,
      parkingSpaces: p.parkingSpaces,
      address: p.address,
      neighborhood: p.neighborhood,
      city: p.city,
      featured: p.featured,
    });
  };

  const handleSavePropertyEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingProp) return;
    const res = await fetch(`/api/properties/${reviewingProp.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(propEditForm),
    });
    const data = await res.json();
    if (res.ok) {
      notify(`Imóvel ${reviewingProp.code} atualizado com sucesso!`);
      setReviewingProp(data.property);
      setEditingPropMode(false);
      loadAll();
    } else {
      notify(data.error || "Erro ao salvar alterações.", true);
    }
  };

  const handlePropertyStatus = async (id: string, status: "APPROVED" | "REJECTED") => {
    const res = await fetch(`/api/properties/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify(`Imóvel ${status === "APPROVED" ? "aprovado" : "rejeitado"} com sucesso.`);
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
    payload: Record<string, unknown>
  ) => {
    const res = await fetch(`/api/visits/${visitId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      const assignedMsg =
        payload.action === "queue" && data.visit?.assignedTo
          ? `Encaminhado pela fila para ${data.visit.assignedTo.name}!`
          : "Atendimento atualizado com sucesso!";
      notify(assignedMsg);
      loadAll();
    } else {
      notify(data.error || "Erro ao atualizar atendimento.", true);
    }
  };

  const openEditVisitModal = (v: VisitDTO) => {
    setEditingVisit(v);
    setVisitEditForm({
      clientName: v.clientName,
      clientPhone: v.clientPhone,
      clientEmail: v.clientEmail,
      preferredDate: v.preferredDate,
      notes: v.notes || "",
      stage: v.stage || "MARCACAO",
      status: v.status,
      assignedToId: v.assignedTo?.id || "",
    });
  };

  const handleSaveVisitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVisit) return;
    await handleVisitAction(editingVisit.id, visitEditForm);
    setEditingVisit(null);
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

  const togglePostChannel = (ch: string) => {
    setBlogForm((prev) => ({
      ...prev,
      channels: prev.channels.includes(ch)
        ? prev.channels.filter((c) => c !== ch)
        : [...prev.channels, ch],
    }));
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
      notify(
        `Post publicado e encaminhado para: ${blogForm.channels.join(", ")}!`
      );
      setBlogForm({
        title: "",
        summary: "",
        sourceName: "LIA Imobi",
        sourceUrl: "",
        category: "Mercado Imobiliário",
        imageUrl: "",
        channels: ["SITE", "INSTAGRAM", "FACEBOOK"],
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

  const pendingProps = properties.filter((p) => p.status === "PENDING");
  const filteredProperties =
    propFilter === "ALL"
      ? properties
      : properties.filter((p) => p.status === propFilter);
  const pendingVisitsCount = visits.filter((v) => v.status === "PENDING").length;
  const staffUsers = users.filter((u) => u.role.level < 99);

  const previewImg =
    blogForm.imageUrl ||
    "https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=900&q=80";

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-5">
      {/* Header Admin */}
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
            Aprovações, edição de empreendimentos, atendimentos, Kanban, ranking e gerador de posts multi-canal.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
          <button
            type="button"
            onClick={() => setTab("approvals")}
            className="bg-amber-500/20 hover:bg-amber-500/30 px-3 py-2.5 rounded-xl border border-amber-400/30 transition-colors"
          >
            <div className="text-lg font-bold text-amber-300">
              {pendingProps.length}
            </div>
            <div className="text-[11px] text-amber-200">Aprovações</div>
          </button>
          <button
            type="button"
            onClick={() => setTab("properties")}
            className="bg-white/10 hover:bg-white/20 px-3 py-2.5 rounded-xl transition-colors"
          >
            <div className="text-lg font-bold">{properties.length}</div>
            <div className="text-[11px] text-slate-300">Imóveis</div>
          </button>
          <button
            type="button"
            onClick={() => setTab("kanban")}
            className="bg-emerald-500/20 hover:bg-emerald-500/30 px-3 py-2.5 rounded-xl border border-emerald-400/30 transition-colors"
          >
            <div className="text-lg font-bold text-emerald-300">
              {visits.length}
            </div>
            <div className="text-[11px] text-emerald-200">Atendimentos</div>
          </button>
          <button
            type="button"
            onClick={() => setTab("blog")}
            className="bg-white/10 hover:bg-white/20 px-3 py-2.5 rounded-xl transition-colors"
          >
            <div className="text-lg font-bold">{blogPosts.length}</div>
            <div className="text-[11px] text-slate-300">Posts/Blog</div>
          </button>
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

      {/* Navegação de Abas (Responsiva Desktop + Mobile) */}
      <div className="flex gap-2 overflow-x-auto pb-2 border-b border-slate-200">
        {[
          {
            id: "approvals",
            label: `Fila de Aprovação (${pendingProps.length})`,
            icon: Clock,
          },
          {
            id: "properties",
            label: "Empreendimentos",
            icon: Building2,
          },
          {
            id: "visits",
            label: `Agendamentos (${pendingVisitsCount} novos)`,
            icon: Headphones,
          },
          {
            id: "kanban",
            label: "Kanban Atendimentos",
            icon: Columns3,
          },
          {
            id: "blog",
            label: "Gerador de Posts",
            icon: Newspaper,
          },
          {
            id: "ranking",
            label: "Ranking Equipe",
            icon: Trophy,
          },
          {
            id: "users",
            label: "Funcionários & Clientes",
            icon: Users,
          },
          {
            id: "roles",
            label: "Cargos & Privilégios",
            icon: Layers,
          },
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

      {/* ABA: FILA DE APROVAÇÃO DEDICADA */}
      {tab === "approvals" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-600" />
                Fila de Aprovação de Imóveis ({pendingProps.length})
              </h2>
              <p className="text-xs text-slate-500">
                Imóveis enviados por proprietários aguardando avaliação antes de aparecer no site.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTab("properties")}
              className="text-xs font-semibold text-amber-700 hover:underline"
            >
              Ver todos os empreendimentos →
            </button>
          </div>
          {pendingProps.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Nenhum imóvel pendente de aprovação no momento.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingProps.map((p) => (
                <PropertyRow
                  key={p.id}
                  property={p}
                  canApprove={perms.includes("properties:approve")}
                  canEdit={perms.includes("properties:edit")}
                  onOpen={(prop, edit) => openPropertyModal(prop, edit)}
                  onApprove={(id) => handlePropertyStatus(id, "APPROVED")}
                  onReject={(id) => handlePropertyStatus(id, "REJECTED")}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ABA: TODOS OS EMPREENDIMENTOS (EDITAR & VISUALIZAR APROVADOS) */}
      {tab === "properties" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-slate-900">
                Todos os Empreendimentos ({filteredProperties.length})
              </h2>
              <p className="text-xs text-slate-500">
                Visualize e edite qualquer imóvel já aprovado, pendente ou recusado.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(["ALL", "APPROVED", "PENDING", "REJECTED"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setPropFilter(st)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    propFilter === st
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {st === "ALL"
                    ? "Todos"
                    : st === "APPROVED"
                    ? "Aprovados"
                    : st === "PENDING"
                    ? "Pendentes"
                    : "Recusados"}
                </button>
              ))}
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {filteredProperties.map((p) => (
              <PropertyRow
                key={p.id}
                property={p}
                canApprove={perms.includes("properties:approve")}
                canEdit={perms.includes("properties:edit")}
                onOpen={(prop, edit) => openPropertyModal(prop, edit)}
                onApprove={(id) => handlePropertyStatus(id, "APPROVED")}
                onReject={(id) => handlePropertyStatus(id, "REJECTED")}
              />
            ))}
          </div>
        </div>
      )}

      {/* ABA: AGENDAMENTOS (ENCAMINHAR ESPECÍFICO OU FILA ROUND-ROBIN + EDITAR) */}
      {tab === "visits" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-slate-900">
                Área dos Funcionários — Agendamentos & Fila
              </h2>
              <p className="text-xs text-slate-500">
                Encaminhe o cliente para um funcionário específico ou envie para a Fila Round-Robin (distribui 1 visita por funcionário antes de repetir).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTab("kanban")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
            >
              <Columns3 className="w-3.5 h-3.5" /> Abrir Kanban
            </button>
          </div>
          {visits.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Nenhum atendimento registrado.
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
                          : "Aguardando"}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold">
                        Etapa:{" "}
                        {KANBAN_STAGES.find((s) => s.key === v.stage)?.label ||
                          "Marcação"}
                      </span>
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> {v.preferredDate}
                      </span>
                    </div>
                    <div className="font-bold text-sm text-slate-900">
                      {v.clientName} •{" "}
                      <span className="font-normal text-slate-600">
                        {v.clientPhone} ({v.clientEmail})
                      </span>
                    </div>
                    <div className="text-xs text-slate-600">
                      Imóvel: <strong>{v.property.code}</strong> — {v.property.title} ({v.property.city}/PE)
                    </div>
                    {v.assignedTo ? (
                      <div className="text-xs text-emerald-700 font-semibold">
                        Responsável: {v.assignedTo.name}
                      </div>
                    ) : (
                      <div className="text-xs text-amber-700 font-medium">
                        Sem funcionário atribuído
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={v.assignedTo?.id || ""}
                      onChange={(e) =>
                        handleVisitAction(v.id, {
                          assignedToId: e.target.value,
                        })
                      }
                      className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white font-medium"
                    >
                      <option value="">Encaminhar p/ funcionário...</option>
                      {staffUsers.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name} ({st.role.name})
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        handleVisitAction(v.id, { action: "queue" })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Fila (Round-Robin)
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditVisitModal(v)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Editar Card
                    </button>

                    <a
                      href={`https://wa.me/55${v.clientPhone.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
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

      {/* ABA: KANBAN DE ATENDIMENTOS (5 ETAPAS) */}
      {tab === "kanban" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <Columns3 className="w-5 h-5 text-amber-600" />
                Kanban de Atendimentos
              </h2>
              <p className="text-xs text-slate-500">
                Arraste os cards entre as etapas (no desktop) ou use o seletor de etapa em cada card (no celular).
              </p>
            </div>
          </div>

          <div className="flex gap-4 overflow-x-auto pb-4">
            {KANBAN_STAGES.map((stage) => {
              const stageVisits = visits.filter(
                (v) => (v.stage || "MARCACAO") === stage.key
              );
              return (
                <div
                  key={stage.key}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    const visitId = e.dataTransfer.getData("text/plain");
                    if (visitId) {
                      handleVisitAction(visitId, { stage: stage.key });
                    }
                  }}
                  className={`w-[280px] sm:w-[260px] lg:flex-1 shrink-0 rounded-2xl border p-3 space-y-3 min-h-[420px] ${stage.color}`}
                >
                  <div className="flex items-center justify-between px-1">
                    <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800">
                      {stage.label}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-white text-slate-800 text-xs font-bold shadow-sm">
                      {stageVisits.length}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {stageVisits.map((v) => (
                      <div
                        key={v.id}
                        draggable
                        onDragStart={(e) =>
                          e.dataTransfer.setData("text/plain", v.id)
                        }
                        className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm space-y-2 cursor-grab active:cursor-grabbing"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded font-semibold">
                            {v.property.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => openEditVisitModal(v)}
                            className="text-xs text-amber-700 font-semibold hover:underline inline-flex items-center gap-1"
                          >
                            <Pencil className="w-3 h-3" /> Editar
                          </button>
                        </div>

                        <div>
                          <div className="font-bold text-xs text-slate-900">
                            {v.clientName}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {v.property.title}
                          </div>
                        </div>

                        <div className="text-[11px] text-slate-600 space-y-0.5">
                          <div>📅 {v.preferredDate}</div>
                          <div>📱 {v.clientPhone}</div>
                          <div className="font-medium text-emerald-700">
                            👤 {v.assignedTo?.name || "Na fila / Sem corretor"}
                          </div>
                        </div>

                        <select
                          value={v.stage || "MARCACAO"}
                          onChange={(e) =>
                            handleVisitAction(v.id, { stage: e.target.value })
                          }
                          className="w-full px-2 py-1 border border-slate-200 rounded-lg text-[11px] bg-slate-50 font-medium"
                        >
                          {KANBAN_STAGES.map((st) => (
                            <option key={st.key} value={st.key}>
                              Mover para: {st.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ABA: GERADOR DE POSTS (SITE + INSTAGRAM + FACEBOOK COM PRÉVIAS) */}
      {tab === "blog" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Formulário de Geração de Post */}
            <form
              onSubmit={handleCreateBlog}
              className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4"
            >
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Gerador de Posts Multi-Canal
                </h2>
                <p className="text-xs text-slate-500">
                  Crie o conteúdo uma vez e visualize as prévias para Site, Instagram e Facebook antes de publicar.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Canais de Destino
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "SITE", label: "Site / Blog", icon: Globe },
                    { id: "INSTAGRAM", label: "Instagram", icon: Camera },
                    { id: "FACEBOOK", label: "Facebook", icon: Megaphone },
                  ].map((ch) => {
                    const Icon = ch.icon;
                    const active = blogForm.channels.includes(ch.id);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => togglePostChannel(ch.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          active
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-white text-slate-600 border-slate-200"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" /> {ch.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <input
                type="text"
                required
                placeholder="Título / Chamada principal do post"
                value={blogForm.title}
                onChange={(e) =>
                  setBlogForm({ ...blogForm, title: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              />

              <textarea
                required
                rows={3}
                placeholder="Resumo para o site e legenda para Instagram/Facebook..."
                value={blogForm.summary}
                onChange={(e) =>
                  setBlogForm({ ...blogForm, summary: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Fonte / Assinatura (ex: LIA Imobi)"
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
                placeholder="Link de referência (opcional)"
                value={blogForm.sourceUrl}
                onChange={(e) =>
                  setBlogForm({ ...blogForm, sourceUrl: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              />

              <div className="p-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 space-y-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <Upload className="w-4 h-4 text-amber-600" />
                  Enviar Foto do Post (Upload)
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
                  value={
                    blogForm.imageUrl.startsWith("data:")
                      ? "Imagem carregada via upload"
                      : blogForm.imageUrl
                  }
                  onChange={(e) =>
                    setBlogForm({ ...blogForm, imageUrl: e.target.value })
                  }
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={!perms.includes("blog:manage")}
                className="w-full py-2.5 bg-amber-600 text-white rounded-xl text-sm font-semibold hover:bg-amber-700 disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                Publicar no Site e Perfis Selecionados
              </button>
            </form>

            {/* Prévias em Tempo Real: Site, Instagram e Facebook */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  Prévia da Publicação
                </h2>
                <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
                  {(["SITE", "INSTAGRAM", "FACEBOOK"] as const).map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setPreviewChannel(ch)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                        previewChannel === ch
                          ? "bg-slate-900 text-white"
                          : "text-slate-600"
                      }`}
                    >
                      {ch === "SITE"
                        ? "Site"
                        : ch === "INSTAGRAM"
                        ? "Instagram"
                        : "Facebook"}
                    </button>
                  ))}
                </div>
              </div>

              {previewChannel === "SITE" && (
                <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewImg}
                    alt="Prévia Site"
                    className="w-full h-48 object-cover"
                  />
                  <div className="p-4 space-y-2 bg-white">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
                      {blogForm.category}
                    </span>
                    <h3 className="font-bold text-slate-900">
                      {blogForm.title || "Título do seu artigo no Blog LIA Imobi"}
                    </h3>
                    <p className="text-xs text-slate-600">
                      {blogForm.summary ||
                        "Aqui aparecerá o resumo da matéria exibido para os clientes no portal."}
                    </p>
                  </div>
                </div>
              )}

              {previewChannel === "INSTAGRAM" && (
                <div className="max-w-sm mx-auto rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                  <div className="px-3.5 py-2.5 flex items-center gap-2 border-b border-slate-100">
                    <div className="w-7 h-7 rounded-full bg-slate-900 text-amber-400 flex items-center justify-center text-[10px] font-bold">
                      LIA
                    </div>
                    <div className="text-xs font-bold text-slate-900">
                      liaimobi.pe
                    </div>
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewImg}
                    alt="Prévia Instagram"
                    className="w-full aspect-square object-cover"
                  />
                  <div className="p-3.5 space-y-2">
                    <div className="flex items-center gap-3 text-slate-800">
                      <Heart className="w-5 h-5" />
                      <MessageCircle className="w-5 h-5" />
                      <Share2 className="w-5 h-5" />
                    </div>
                    <p className="text-xs text-slate-800">
                      <strong className="mr-1">liaimobi.pe</strong>
                      {blogForm.title || "Novo destaque em Pernambuco!"}{" "}
                      {blogForm.summary}
                    </p>
                    <p className="text-[11px] text-blue-700">
                      #LIAImobi #Recife #Olinda #Paulista #Pernambuco #ImoveisPE
                    </p>
                  </div>
                </div>
              )}

              {previewChannel === "FACEBOOK" && (
                <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                  <div className="p-3.5 flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
                      LIA
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        LIA Imobi Pernambuco
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Agora mesmo • Público
                      </div>
                    </div>
                  </div>
                  <p className="px-3.5 pb-3 text-xs text-slate-800">
                    <strong>{blogForm.title || "Confira as novidades do mercado em PE!"}</strong>
                    <br />
                    {blogForm.summary}
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewImg}
                    alt="Prévia Facebook"
                    className="w-full h-52 object-cover"
                  />
                  <div className="px-4 py-2.5 border-t border-slate-100 flex justify-around text-xs font-semibold text-slate-600">
                    <span>👍 Curtir</span>
                    <span>💬 Comentar</span>
                    <span>↗️ Compartilhar</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Scraper + Lista de matérias com alteração de foto */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit">
              <h3 className="font-bold text-slate-900">
                Scraper de Notícias PE
              </h3>
              <p className="text-xs text-slate-600">
                Busca automática em JC Online/NE10, Folha de PE, Moura Dubeux e ADEMI-PE.
              </p>
              <button
                type="button"
                onClick={handleRunScraper}
                disabled={scraping || !perms.includes("blog:scrape")}
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${scraping ? "animate-spin" : ""}`} />
                {scraping ? "Coletando..." : "Executar Scraper PE"}
              </button>
              {scrapeDetails.length > 0 && (
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs">
                  {scrapeDetails.map((d) => (
                    <div key={d.source} className="p-2.5 flex justify-between">
                      <span className="font-semibold">{d.source}</span>
                      <span>{d.found} itens • {d.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h3 className="font-bold text-slate-900">
                Posts Publicados & Upload de Fotos ({blogPosts.length})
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
                        className="w-12 h-12 rounded-lg object-cover shrink-0 bg-slate-100"
                      />
                      <div>
                        <div className="font-semibold text-xs text-slate-900 line-clamp-1">
                          {post.title}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {post.category} • Canais:{" "}
                          {(post.channels || ["SITE", "INSTAGRAM", "FACEBOOK"]).join(", ")}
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
        </div>
      )}

      {/* ABA: RANKING DE PRODUTIVIDADE */}
      {tab === "ranking" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              Ranking de Produtividade da Equipe
            </h2>
            <p className="text-xs text-slate-500">
              Visitas concluídas (30 pts), imóveis aprovados (15 pts) e atendimentos em andamento (10 pts).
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
                    <span className="text-slate-500">Concluídas: </span>
                    <strong className="text-emerald-700">{emp.completedVisits}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Em Atendimento: </span>
                    <strong className="text-blue-700">{emp.activeVisits}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Imóveis: </span>
                    <strong className="text-slate-900">{emp.approvedProperties}</strong>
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

      {/* ABA: USUÁRIOS */}
      {tab === "users" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h2 className="font-bold text-slate-900">
              Equipe e Clientes Cadastrados
            </h2>
            <p className="text-xs text-slate-500">
              Altere cargos de usuários em níveis abaixo do seu (Nível {">"} {user.role.level}).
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
                    <div className="font-semibold text-sm text-slate-900">{u.name}</div>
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

      {/* ABA: CARGOS & PRIVILÉGIOS (TRADUZIDOS) */}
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
                          Acesso apenas de cliente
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
            <input
              type="text"
              value={newRoleDesc}
              onChange={(e) => setNewRoleDesc(e.target.value)}
              placeholder="Descrição do cargo..."
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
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
                    <div className="font-semibold text-slate-900">{p.label}</div>
                    <div className="text-slate-500">{p.description}</div>
                  </div>
                </label>
              ))}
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

      {/* MODAL DE VISUALIZAÇÃO & EDIÇÃO DE IMÓVEL (APROVADOS E PENDENTES) */}
      {reviewingProp && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <div>
                <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded">
                  {reviewingProp.code}
                </span>
                <h2 className="text-lg font-bold text-slate-900 mt-1">
                  {editingPropMode ? "Editar Empreendimento" : "Visualizar / Avaliar Imóvel"}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {perms.includes("properties:edit") && (
                  <button
                    type="button"
                    onClick={() => setEditingPropMode(!editingPropMode)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50"
                  >
                    {editingPropMode ? "Voltar p/ Visualização" : "Editar Dados"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setReviewingProp(null)}
                  className="p-2 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {editingPropMode ? (
              <form onSubmit={handleSavePropertyEdit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Título
                  </label>
                  <input
                    type="text"
                    required
                    value={String(propEditForm.title || "")}
                    onChange={(e) =>
                      setPropEditForm({ ...propEditForm, title: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Preço (R$)
                    </label>
                    <input
                      type="number"
                      required
                      value={String(propEditForm.price || 0)}
                      onChange={(e) =>
                        setPropEditForm({ ...propEditForm, price: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Condomínio (R$)
                    </label>
                    <input
                      type="number"
                      value={String(propEditForm.condoFee || 0)}
                      onChange={(e) =>
                        setPropEditForm({
                          ...propEditForm,
                          condoFee: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Área (m²)
                    </label>
                    <input
                      type="number"
                      value={String(propEditForm.area || 0)}
                      onChange={(e) =>
                        setPropEditForm({ ...propEditForm, area: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Cidade (PE)
                    </label>
                    <select
                      value={String(propEditForm.city || "Recife")}
                      onChange={(e) =>
                        setPropEditForm({ ...propEditForm, city: e.target.value })
                      }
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
                      Bairro
                    </label>
                    <input
                      type="text"
                      value={String(propEditForm.neighborhood || "")}
                      onChange={(e) =>
                        setPropEditForm({
                          ...propEditForm,
                          neighborhood: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Endereço
                    </label>
                    <input
                      type="text"
                      value={String(propEditForm.address || "")}
                      onChange={(e) =>
                        setPropEditForm({ ...propEditForm, address: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Descrição
                  </label>
                  <textarea
                    rows={4}
                    value={String(propEditForm.description || "")}
                    onChange={(e) =>
                      setPropEditForm({ ...propEditForm, description: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(propEditForm.featured)}
                    onChange={(e) =>
                      setPropEditForm({ ...propEditForm, featured: e.target.checked })
                    }
                  />
                  Destacar imóvel na página inicial
                </label>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800"
                  >
                    Salvar Alterações
                  </button>
                </div>
              </form>
            ) : (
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
                      {PROPERTY_TYPE_LABELS[reviewingProp.type] || reviewingProp.type}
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

                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {reviewingProp.description}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
                  <Link
                    href={`/imoveis/${reviewingProp.id}`}
                    target="_blank"
                    className="text-xs font-semibold text-amber-700 hover:underline"
                  >
                    Abrir página pública ↗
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
                        {reviewingProp.status !== "REJECTED" && (
                          <button
                            type="button"
                            onClick={() =>
                              handlePropertyStatus(reviewingProp.id, "REJECTED")
                            }
                            className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-amber-100 text-amber-900 text-xs font-semibold hover:bg-amber-200"
                          >
                            <XCircle className="w-4 h-4" /> Rejeitar
                          </button>
                        )}
                        {reviewingProp.status !== "APPROVED" && (
                          <button
                            type="button"
                            onClick={() =>
                              handlePropertyStatus(reviewingProp.id, "APPROVED")
                            }
                            className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="w-4 h-4" /> Aprovar e Publicar
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL DE EDIÇÃO DO CARD DE ATENDIMENTO */}
      {editingVisit && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveVisitEdit}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Editar Card de Atendimento
              </h2>
              <button
                type="button"
                onClick={() => setEditingVisit(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome do Cliente
                </label>
                <input
                  type="text"
                  required
                  value={visitEditForm.clientName}
                  onChange={(e) =>
                    setVisitEditForm({ ...visitEditForm, clientName: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    WhatsApp
                  </label>
                  <input
                    type="text"
                    required
                    value={visitEditForm.clientPhone}
                    onChange={(e) =>
                      setVisitEditForm({ ...visitEditForm, clientPhone: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Data / Horário
                  </label>
                  <input
                    type="text"
                    required
                    value={visitEditForm.preferredDate}
                    onChange={(e) =>
                      setVisitEditForm({
                        ...visitEditForm,
                        preferredDate: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Etapa (Kanban)
                  </label>
                  <select
                    value={visitEditForm.stage}
                    onChange={(e) =>
                      setVisitEditForm({ ...visitEditForm, stage: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                  >
                    {KANBAN_STAGES.map((st) => (
                      <option key={st.key} value={st.key}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Responsável
                  </label>
                  <select
                    value={visitEditForm.assignedToId}
                    onChange={(e) =>
                      setVisitEditForm({
                        ...visitEditForm,
                        assignedToId: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                  >
                    <option value="">Sem responsável</option>
                    {staffUsers.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Observações
                </label>
                <textarea
                  rows={2}
                  value={visitEditForm.notes}
                  onChange={(e) =>
                    setVisitEditForm({ ...visitEditForm, notes: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-slate-900 text-white rounded-xl font-semibold text-sm hover:bg-slate-800"
            >
              Salvar Card
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function PropertyRow({
  property,
  canApprove,
  canEdit,
  onOpen,
  onApprove,
  onReject,
}: {
  property: PropertyDTO;
  canApprove: boolean;
  canEdit: boolean;
  onOpen: (p: PropertyDTO, startInEdit: boolean) => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}) {
  return (
    <div
      onClick={() => onOpen(property, false)}
      className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-amber-50/40 cursor-pointer transition-colors"
    >
      <div className="flex items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={
            property.images[0] ||
            "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=200&q=80"
          }
          alt={property.title}
          className="w-16 h-16 rounded-xl object-cover shrink-0 bg-slate-100"
        />
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded">
              {property.code}
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                property.status === "APPROVED"
                  ? "bg-emerald-100 text-emerald-800"
                  : property.status === "PENDING"
                  ? "bg-amber-100 text-amber-800"
                  : "bg-red-100 text-red-800"
              }`}
            >
              {property.status === "APPROVED"
                ? "Aprovado"
                : property.status === "PENDING"
                ? "Pendente"
                : "Recusado"}
            </span>
            <span className="text-xs text-slate-500">
              {property.city}/PE • {formatCurrency(property.price)}
            </span>
          </div>
          <div className="font-semibold text-slate-900 text-sm">
            {property.title}
          </div>
          <div className="text-xs text-slate-500">
            {property.address}, {property.neighborhood}
          </div>
        </div>
      </div>

      <div
        className="flex flex-wrap items-center gap-2 shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => onOpen(property, false)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
        >
          <Eye className="w-3.5 h-3.5" /> Visualizar
        </button>
        {canEdit && (
          <button
            type="button"
            onClick={() => onOpen(property, true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
          >
            <Pencil className="w-3.5 h-3.5" /> Editar
          </button>
        )}
        {canApprove && property.status !== "APPROVED" && (
          <button
            type="button"
            onClick={() => onApprove(property.id)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Aprovar
          </button>
        )}
        {canApprove && property.status === "PENDING" && (
          <button
            type="button"
            onClick={() => onReject(property.id)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-100 text-amber-900 text-xs font-semibold hover:bg-amber-200"
          >
            <XCircle className="w-3.5 h-3.5" /> Rejeitar
          </button>
        )}
      </div>
    </div>
  );
}
