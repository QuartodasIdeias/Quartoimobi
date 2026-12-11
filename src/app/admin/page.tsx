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
} from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { PERMISSION_CATALOG, PermissionKey } from "@/lib/permissions";
import { PropertyDTO, formatCurrency } from "@/types/property";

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

export default function AdminDashboardPage() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState<"properties" | "blog" | "users" | "roles">("properties");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Dados
  const [properties, setProperties] = useState<PropertyDTO[]>([]);
  const [roles, setRoles] = useState<RoleDTO[]>([]);
  const [users, setUsers] = useState<AdminUserDTO[]>([]);
  const [scraping, setScraping] = useState(false);
  const [scrapeDetails, setScrapeDetails] = useState<
    { source: string; found: number; status: string }[]
  >([]);

  // Novo cargo hierárquico
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleLevel, setNewRoleLevel] = useState("5");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [newRolePerms, setNewRolePerms] = useState<PermissionKey[]>(["admin:access"]);

  // Nova matéria manual
  const [blogForm, setBlogForm] = useState({
    title: "",
    summary: "",
    sourceName: "",
    sourceUrl: "",
    category: "Mercado Imobiliário",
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

  const handlePropertyStatus = async (id: string, status: "APPROVED" | "REJECTED") => {
    const res = await fetch(`/api/properties/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify(`Imóvel ${status === "APPROVED" ? "aprovado" : "rejeitado"} com sucesso.`);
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
      loadAll();
    } else {
      const d = await res.json();
      notify(d.error || "Sem permissão para excluir.", true);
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
      notify("Matéria publicada no Blog!");
      setBlogForm({
        title: "",
        summary: "",
        sourceName: "",
        sourceUrl: "",
        category: "Mercado Imobiliário",
      });
    } else {
      notify(data.error || "Erro ao publicar.", true);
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
    return <div className="max-w-6xl mx-auto p-8 text-sm text-slate-500">Carregando...</div>;
  }

  if (!user || !hasAdmin) {
    return (
      <div className="max-w-lg mx-auto mt-14 bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
        <Lock className="w-10 h-10 text-red-500 mx-auto" />
        <h1 className="text-xl font-bold text-slate-900">Área Administrativa Restrita</h1>
        <p className="text-sm text-slate-600">
          Sua conta atual não possui privilégio de acesso administrativo. Entre com a conta teste{" "}
          <code className="font-mono">contateste@gmail.com</code> para testar todos os recursos.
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

  const pendingCount = properties.filter((p) => p.status === "PENDING").length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header Admin */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            {user.role.name} • Nível Hierárquico {user.role.level}
          </div>
          <h1 className="text-2xl font-bold">Painel Administrativo — LIA Imobi</h1>
          <p className="text-xs text-slate-300 mt-1">
            Hierarquia estrita ativa: você gerencia cargos e usuários de níveis superiores a {user.role.level}.
          </p>
        </div>
        <div className="flex gap-3 text-center">
          <div className="bg-white/10 px-4 py-2.5 rounded-xl">
            <div className="text-xl font-bold">{properties.length}</div>
            <div className="text-[11px] text-slate-300">Imóveis</div>
          </div>
          <div className="bg-amber-500/20 px-4 py-2.5 rounded-xl border border-amber-400/30">
            <div className="text-xl font-bold text-amber-300">{pendingCount}</div>
            <div className="text-[11px] text-amber-200">Pendentes</div>
          </div>
          <div className="bg-white/10 px-4 py-2.5 rounded-xl">
            <div className="text-xl font-bold">{roles.length}</div>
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
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setTab("properties")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
            tab === "properties"
              ? "bg-slate-900 text-white"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Building2 className="w-4 h-4" />
          Imóveis & Captações ({pendingCount} pendentes)
        </button>

        <button
          type="button"
          onClick={() => setTab("blog")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
            tab === "blog"
              ? "bg-slate-900 text-white"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Newspaper className="w-4 h-4" />
          Blog & Scraper PE
        </button>

        <button
          type="button"
          onClick={() => setTab("users")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
            tab === "users"
              ? "bg-slate-900 text-white"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Users className="w-4 h-4" />
          Usuários
        </button>

        <button
          type="button"
          onClick={() => setTab("roles")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
            tab === "roles"
              ? "bg-slate-900 text-white"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Layers className="w-4 h-4" />
          Hierarquia & Privilégios
        </button>
      </div>

      {/* ABA 1: IMÓVEIS */}
      {tab === "properties" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">
              Catálogo e Fila de Aprovação
            </h2>
            <Link
              href="/anunciar"
              className="text-xs font-semibold text-amber-700 hover:underline"
            >
              + Cadastrar Imóvel
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {properties.map((p) => (
              <div
                key={p.id}
                className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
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
                      {p.status}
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
                    {p.owner && ` • Enviado por: ${p.owner.name} (${p.owner.email})`}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {perms.includes("properties:approve") && p.status !== "APPROVED" && (
                    <button
                      type="button"
                      onClick={() => handlePropertyStatus(p.id, "APPROVED")}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Aprovar
                    </button>
                  )}
                  {perms.includes("properties:approve") && p.status !== "REJECTED" && (
                    <button
                      type="button"
                      onClick={() => handlePropertyStatus(p.id, "REJECTED")}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-100 text-amber-800 text-xs font-semibold hover:bg-amber-200"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Rejeitar
                    </button>
                  )}
                  {perms.includes("properties:delete") && (
                    <button
                      type="button"
                      onClick={() => handleDeleteProperty(p.id)}
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                      title="Excluir imóvel"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA 2: BLOG & SCRAPER */}
      {tab === "blog" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              Scraper Automático de Pernambuco
            </h2>
            <p className="text-sm text-slate-600">
              Coleta notícias recentes sobre o mercado imobiliário e lançamentos em portais e construtoras de PE (JC Online/NE10, Folha de PE, Moura Dubeux e ADEMI-PE).
            </p>
            <button
              type="button"
              onClick={handleRunScraper}
              disabled={scraping || !perms.includes("blog:scrape")}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${scraping ? "animate-spin" : ""}`} />
              {scraping ? "Executando coleta..." : "Executar Scraper PE Agora"}
            </button>

            {scrapeDetails.length > 0 && (
              <div className="mt-4 border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs">
                {scrapeDetails.map((d) => (
                  <div key={d.source} className="p-3 flex justify-between">
                    <span className="font-semibold text-slate-800">{d.source}</span>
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
              Publicar Matéria Manualmente
            </h2>
            <input
              type="text"
              required
              placeholder="Título da matéria"
              value={blogForm.title}
              onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
            <textarea
              required
              rows={2}
              placeholder="Resumo da notícia"
              value={blogForm.summary}
              onChange={(e) => setBlogForm({ ...blogForm, summary: e.target.value })}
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
            <button
              type="submit"
              disabled={!perms.includes("blog:manage")}
              className="px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-semibold hover:bg-amber-700 disabled:opacity-50"
            >
              Publicar no Blog
            </button>
          </form>
        </div>
      )}

      {/* ABA 3: USUÁRIOS */}
      {tab === "users" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h2 className="font-bold text-slate-900">
              Usuários Cadastrados e Atribuição de Cargo
            </h2>
            <p className="text-xs text-slate-500">
              Apenas usuários em níveis inferiores ao seu ({">"} Nível {user.role.level}) podem ter o cargo alterado.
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
                    <span className="text-xs font-mono bg-slate-100 px-2 py-1 rounded">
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

      {/* ABA 4: HIERARQUIA E PRIVILÉGIOS */}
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
                            Sistema
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-500">
                          {r._count?.users ?? 0} usuários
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
                          Sem privilégios administrativos
                        </span>
                      ) : (
                        r.permissions.map((perm) => (
                          <span
                            key={perm}
                            className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-mono"
                          >
                            {perm}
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
              Defina o nome, o nível hierárquico (maior que {user.role.level}) e selecione o conjunto de privilégios desejado.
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
                Conjunto de Privilégios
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
                      <div className="font-semibold text-slate-900">{p.label}</div>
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
    </div>
  );
}
