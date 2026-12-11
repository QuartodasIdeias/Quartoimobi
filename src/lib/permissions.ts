export const PERMISSION_CATALOG = [
  {
    key: "admin:access",
    label: "Acessar Painel Admin",
    category: "Acesso Geral",
    description: "Permite entrar na área administrativa da LIA Imobi.",
  },
  {
    key: "properties:view_all",
    label: "Ver Todos os Imóveis",
    category: "Imóveis",
    description: "Visualiza imóveis pendentes, aprovados e rejeitados.",
  },
  {
    key: "properties:create",
    label: "Cadastrar Imóveis",
    category: "Imóveis",
    description: "Cria novos imóveis diretamente no catálogo.",
  },
  {
    key: "properties:edit",
    label: "Editar Imóveis",
    category: "Imóveis",
    description: "Edita dados, valores e status de qualquer imóvel.",
  },
  {
    key: "properties:approve",
    label: "Aprovar/Rejeitar Captações",
    category: "Imóveis",
    description: "Modera imóveis enviados por proprietários na área de captação.",
  },
  {
    key: "properties:delete",
    label: "Excluir Imóveis",
    category: "Imóveis",
    description: "Remove imóveis permanentemente do sistema.",
  },
  {
    key: "blog:manage",
    label: "Gerenciar Blog",
    category: "Blog & Conteúdo",
    description: "Cria, edita e remove matérias do blog.",
  },
  {
    key: "blog:scrape",
    label: "Executar Scraper PE",
    category: "Blog & Conteúdo",
    description: "Dispara coleta automática em portais e construtoras de Pernambuco.",
  },
  {
    key: "users:view",
    label: "Visualizar Usuários",
    category: "Usuários & Hierarquia",
    description: "Lista clientes e colaboradores no painel administrativo.",
  },
  {
    key: "users:manage",
    label: "Gerenciar Usuários e Cargos",
    category: "Usuários & Hierarquia",
    description: "Altera cargos de usuários de níveis hierárquicos inferiores.",
  },
  {
    key: "roles:manage",
    label: "Gerenciar Hierarquia e Privilégios",
    category: "Usuários & Hierarquia",
    description: "Cria novos cargos hierárquicos e define conjuntos de privilégios.",
  },
  {
    key: "visits:manage",
    label: "Gerenciar Atendimentos e Visitas",
    category: "Atendimento",
    description: "Visualiza, assume e conclui agendamentos de visitas vindos do site e chatbot.",
  },
] as const;

export type PermissionKey = (typeof PERMISSION_CATALOG)[number]["key"];

export const ALL_PERMISSIONS: PermissionKey[] = PERMISSION_CATALOG.map((p) => p.key);

export function getPermissionLabel(key: string): string {
  const found = PERMISSION_CATALOG.find((p) => p.key === key);
  return found ? found.label : key;
}

export function parsePermissions(raw: string | null | undefined): PermissionKey[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((p): p is PermissionKey =>
        ALL_PERMISSIONS.includes(p as PermissionKey)
      );
    }
    return [];
  } catch {
    return [];
  }
}

export function hasPermission(
  permissions: string[],
  required: PermissionKey
): boolean {
  return permissions.includes(required);
}

/**
 * Hierarquia estrita: nível menor significa maior autoridade (1 = topo).
 * Um ator só pode gerenciar cargos/usuários com nível estritamente maior (número maior),
 * exceto o nível 1 (Diretor Geral) que também pode gerenciar outros de nível >= 2.
 */
export function canManageLevel(actorLevel: number, targetLevel: number): boolean {
  return actorLevel < targetLevel;
}
