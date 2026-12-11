import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { ALL_PERMISSIONS } from "./permissions";

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = runSeed().finally(() => {
    seedPromise = null;
  });
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const existingAdmin = await prisma.user.findUnique({
    where: { email: "contateste@gmail.com" },
  });
  const roleCount = await prisma.role.count();
  const propertyCount = await prisma.property.count();

  if (existingAdmin && roleCount > 0 && propertyCount > 0) {
    return;
  }

  // 1. Cargos hierárquicos iniciais
  const directorRole = await prisma.role.upsert({
    where: { slug: "diretor-geral" },
    update: {},
    create: {
      name: "Diretor Geral",
      slug: "diretor-geral",
      level: 1,
      description: "Autoridade máxima da LIA Imobi com acesso irrestrito e gestão de hierarquia.",
      permissions: JSON.stringify(ALL_PERMISSIONS),
      isSystem: true,
    },
  });

  await prisma.role.upsert({
    where: { slug: "gerente-comercial" },
    update: {},
    create: {
      name: "Gerente Comercial",
      slug: "gerente-comercial",
      level: 2,
      description: "Gerencia equipe de corretores, aprova captações e administra conteúdo.",
      permissions: JSON.stringify([
        "admin:access",
        "properties:view_all",
        "properties:create",
        "properties:edit",
        "properties:approve",
        "properties:delete",
        "blog:manage",
        "blog:scrape",
        "users:view",
        "users:manage",
      ]),
      isSystem: false,
    },
  });

  const brokerRole = await prisma.role.upsert({
    where: { slug: "corretor-senior" },
    update: {},
    create: {
      name: "Corretor Sênior",
      slug: "corretor-senior",
      level: 3,
      description: "Cadastra, edita e modera imóveis da carteira.",
      permissions: JSON.stringify([
        "admin:access",
        "properties:view_all",
        "properties:create",
        "properties:edit",
        "properties:approve",
      ]),
      isSystem: false,
    },
  });

  await prisma.role.upsert({
    where: { slug: "editor-conteudo" },
    update: {},
    create: {
      name: "Editor de Conteúdo",
      slug: "editor-conteudo",
      level: 4,
      description: "Gerencia o Blog e executa a coleta de notícias de Pernambuco.",
      permissions: JSON.stringify([
        "admin:access",
        "blog:manage",
        "blog:scrape",
      ]),
      isSystem: false,
    },
  });

  const clientRole = await prisma.role.upsert({
    where: { slug: "cliente" },
    update: {},
    create: {
      name: "Cliente",
      slug: "cliente",
      level: 99,
      description: "Cliente ou proprietário cadastrado no portal.",
      permissions: JSON.stringify([]),
      isSystem: true,
    },
  });

  // 2. Usuários iniciais (incluindo conta teste solicitada)
  const adminHash = await bcrypt.hash("oquartodasideias", 10);
  const adminUser = await prisma.user.upsert({
    where: { email: "contateste@gmail.com" },
    update: {
      roleId: directorRole.id,
      passwordHash: adminHash,
    },
    create: {
      name: "Conta Teste LIA (Diretoria)",
      email: "contateste@gmail.com",
      passwordHash: adminHash,
      phone: "(81) 99999-0001",
      twoFactorEnabled: false,
      roleId: directorRole.id,
    },
  });

  const brokerHash = await bcrypt.hash("corretor123", 10);
  await prisma.user.upsert({
    where: { email: "corretor@liaimobi.com.br" },
    update: {},
    create: {
      name: "Marina Albuquerque",
      email: "corretor@liaimobi.com.br",
      passwordHash: brokerHash,
      phone: "(81) 98888-1234",
      twoFactorEnabled: false,
      roleId: brokerRole.id,
    },
  });

  const clientHash = await bcrypt.hash("cliente123", 10);
  const clientUser = await prisma.user.upsert({
    where: { email: "cliente@liaimobi.com.br" },
    update: {},
    create: {
      name: "Lucas Cavalcanti",
      email: "cliente@liaimobi.com.br",
      passwordHash: clientHash,
      phone: "(81) 98777-4321",
      twoFactorEnabled: false,
      roleId: clientRole.id,
    },
  });

  // 3. Imóveis fictícios com endereços reais em Pernambuco (Recife, Olinda, Paulista, Igarassu, Abreu e Lima)
  if (propertyCount === 0) {
    const propertiesData = [
      {
        code: "LIA-1001",
        title: "Apartamento Vista Mar na Av. Boa Viagem",
        description:
          "Apartamento fictício de alto padrão com varanda gourmet panorâmica voltada para o mar de Boa Viagem. Sala ampla para 3 ambientes, piso em porcelanato, cozinha planejada e lazer completo no condomínio.",
        purpose: "BUY",
        type: "APARTMENT",
        status: "APPROVED",
        price: 1280000,
        condoFee: 1350,
        iptu: 420,
        area: 142,
        bedrooms: 4,
        bathrooms: 4,
        suites: 2,
        parkingSpaces: 2,
        address: "Avenida Boa Viagem, 3840",
        neighborhood: "Boa Viagem",
        city: "Recife",
        zipCode: "51021-000",
        latitude: -8.1265,
        longitude: -34.8982,
        images: JSON.stringify([
          "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80",
          "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80",
          "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=80",
        ]),
        amenities: JSON.stringify(["Beira-mar", "Varanda Gourmet", "Piscina", "Academia", "Portaria 24h", "Elevador"]),
        featured: true,
        ownerId: adminUser.id,
      },
      {
        code: "LIA-1002",
        title: "Residencial Parque das Graças — 3 Suítes",
        description:
          "Excelente apartamento nascente na Rua das Graças, próximo ao Parque da Jaqueira, colégios e gastronomia da Zona Norte do Recife. Planta inteligente com dependência completa e área de lazer arborizada.",
        purpose: "BUY",
        type: "APARTMENT",
        status: "APPROVED",
        price: 890000,
        condoFee: 980,
        iptu: 290,
        area: 118,
        bedrooms: 3,
        bathrooms: 4,
        suites: 3,
        parkingSpaces: 2,
        address: "Rua das Graças, 245",
        neighborhood: "Graças",
        city: "Recife",
        zipCode: "52011-200",
        latitude: -8.0468,
        longitude: -34.9012,
        images: JSON.stringify([
          "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80",
          "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
        ]),
        amenities: JSON.stringify(["Varanda", "Piscina", "Salão de Festas", "Playground", "Pet Friendly", "Portaria 24h"]),
        featured: true,
        ownerId: adminUser.id,
      },
      {
        code: "LIA-1003",
        title: "Studio Moderno Mobiliado no Espinheiro",
        description:
          "Studio compacto e mobiliado na Rua do Espinheiro, ideal para estudantes ou executivos. Próximo a hospitais, supermercados e corredores de transporte. Aluguel com taxa de condomínio acessível.",
        purpose: "RENT",
        type: "APARTMENT",
        status: "APPROVED",
        price: 2650,
        condoFee: 450,
        iptu: 110,
        area: 44,
        bedrooms: 1,
        bathrooms: 1,
        suites: 1,
        parkingSpaces: 1,
        address: "Rua do Espinheiro, 580",
        neighborhood: "Espinheiro",
        city: "Recife",
        zipCode: "52020-020",
        latitude: -8.0422,
        longitude: -34.8925,
        images: JSON.stringify([
          "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80",
          "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80",
        ]),
        amenities: JSON.stringify(["Mobiliado", "Ar-condicionado", "Coworking", "Lavanderia", "Elevador"]),
        featured: false,
        ownerId: adminUser.id,
      },
      {
        code: "LIA-1004",
        title: "Casa Térrea com Jardim em Casa Forte",
        description:
          "Casa ampla em rua tranquila arborizada de Casa Forte, a poucos metros da Praça de Casa Forte. Terraço em L, quintal gramado, espaço gourmet com churrasqueira e 4 vagas cobertas.",
        purpose: "BUY",
        type: "HOUSE",
        status: "APPROVED",
        price: 1650000,
        condoFee: 0,
        iptu: 510,
        area: 280,
        bedrooms: 4,
        bathrooms: 5,
        suites: 3,
        parkingSpaces: 4,
        address: "Avenida Dezessete de Agosto, 1490",
        neighborhood: "Casa Forte",
        city: "Recife",
        zipCode: "52061-540",
        latitude: -8.0338,
        longitude: -34.9189,
        images: JSON.stringify([
          "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80",
          "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=80",
        ]),
        amenities: JSON.stringify(["Quintal", "Churrasqueira", "Pet Friendly", "Jardim", "Energia Solar"]),
        featured: true,
        ownerId: adminUser.id,
      },
      {
        code: "LIA-1005",
        title: "Apartamento Brisa de Casa Caiada — Olinda",
        description:
          "Apartamento ventilado a duas quadras da orla de Casa Caiada, em Olinda. Vista livre, varanda integrada, armários planejados na cozinha e quartos. Excelente custo-benefício para morar na RMR Norte.",
        purpose: "BUY",
        type: "APARTMENT",
        status: "APPROVED",
        price: 465000,
        condoFee: 590,
        iptu: 140,
        area: 86,
        bedrooms: 3,
        bathrooms: 2,
        suites: 1,
        parkingSpaces: 2,
        address: "Avenida Carlos de Lima Cavalcante, 2150",
        neighborhood: "Casa Caiada",
        city: "Olinda",
        zipCode: "53130-530",
        latitude: -7.9912,
        longitude: -34.8415,
        images: JSON.stringify([
          "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80",
          "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80",
        ]),
        amenities: JSON.stringify(["Varanda", "Piscina", "Salão de Festas", "Elevador", "Perto da Praia"]),
        featured: true,
        ownerId: adminUser.id,
      },
      {
        code: "LIA-1006",
        title: "Locação Frente Mar em Bairro Novo — Olinda",
        description:
          "Apartamento espaçoso para locação na Avenida Ministro Marcos Freire, de frente para o mar de Bairro Novo. Ideal para famílias que buscam brisa constante e fácil acesso ao Recife.",
        purpose: "RENT",
        type: "APARTMENT",
        status: "APPROVED",
        price: 3200,
        condoFee: 680,
        iptu: 165,
        area: 105,
        bedrooms: 3,
        bathrooms: 3,
        suites: 1,
        parkingSpaces: 1,
        address: "Avenida Ministro Marcos Freire, 1720",
        neighborhood: "Bairro Novo",
        city: "Olinda",
        zipCode: "53030-010",
        latitude: -8.0049,
        longitude: -34.8438,
        images: JSON.stringify([
          "https://images.unsplash.com/photo-1502005229762-cf1b2da7c5d6?auto=format&fit=crop&w=1200&q=80",
          "https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1200&q=80",
        ]),
        amenities: JSON.stringify(["Beira-mar", "Varanda", "Portaria 24h", "Elevador"]),
        featured: false,
        ownerId: adminUser.id,
      },
      {
        code: "LIA-1007",
        title: "Casa em Condomínio Fechado — Jardim Atlântico",
        description:
          "Casa duplex moderna em Jardim Atlântico, Olinda. Condomínio seguro com área de lazer, piscina, campinho e excelente localização próximo à Av. Fagundes Varela.",
        purpose: "BUY",
        type: "HOUSE",
        status: "APPROVED",
        price: 540000,
        condoFee: 420,
        iptu: 130,
        area: 135,
        bedrooms: 3,
        bathrooms: 3,
        suites: 2,
        parkingSpaces: 2,
        address: "Avenida Fagundes Varela, 980",
        neighborhood: "Jardim Atlântico",
        city: "Olinda",
        zipCode: "53140-080",
        latitude: -7.9818,
        longitude: -34.8482,
        images: JSON.stringify([
          "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80",
          "https://images.unsplash.com/photo-1576941089067-2de3c901e126?auto=format&fit=crop&w=1200&q=80",
        ]),
        amenities: JSON.stringify(["Condomínio Fechado", "Piscina", "Churrasqueira", "Pet Friendly"]),
        featured: false,
        ownerId: adminUser.id,
      },
      {
        code: "LIA-1008",
        title: "Apartamento Clube no Janga — Paulista",
        description:
          "Apartamento novo no Janga, a poucos minutos da praia e do Shopping Norte Janga. Condomínio clube completo com piscina adulto/infantil, academia, espaço kids e bicicletário.",
        purpose: "BUY",
        type: "APARTMENT",
        status: "APPROVED",
        price: 335000,
        condoFee: 360,
        iptu: 85,
        area: 68,
        bedrooms: 2,
        bathrooms: 2,
        suites: 1,
        parkingSpaces: 1,
        address: "Avenida Cláudio José Gueiros Leite, 3120",
        neighborhood: "Janga",
        city: "Paulista",
        zipCode: "53439-000",
        latitude: -7.9435,
        longitude: -34.8256,
        images: JSON.stringify([
          "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80",
          "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1200&q=80",
        ]),
        amenities: JSON.stringify(["Piscina", "Academia", "Playground", "Portaria 24h", "Perto da Praia"]),
        featured: true,
        ownerId: adminUser.id,
      },
      {
        code: "LIA-1009",
        title: "Sala Comercial Paulista North Way",
        description:
          "Sala comercial pronta para uso no centro de Paulista, próximo ao Paulista North Way Shopping e terminal integrado. Ideal para clínicas, escritórios de advocacia ou contabilidade.",
        purpose: "RENT",
        type: "COMMERCIAL",
        status: "APPROVED",
        price: 1950,
        condoFee: 320,
        iptu: 95,
        area: 42,
        bedrooms: 0,
        bathrooms: 1,
        suites: 0,
        parkingSpaces: 1,
        address: "Rodovia PE-15, Km 16,5",
        neighborhood: "Centro",
        city: "Paulista",
        zipCode: "53401-445",
        latitude: -7.9408,
        longitude: -34.8732,
        images: JSON.stringify([
          "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80",
          "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1200&q=80",
        ]),
        amenities: JSON.stringify(["Ar-condicionado", "Recepção", "Elevador", "Estacionamento"]),
        featured: false,
        ownerId: adminUser.id,
      },
      {
        code: "LIA-1010",
        title: "Casa Espaçosa em Cruz de Rebouças — Igarassu",
        description:
          "Casa ampla em lote de 300m² em Cruz de Rebouças, Igarassu, com fácil acesso à BR-101 Norte e ao polo industrial. Terraço amplo, sala para 2 ambientes, 3 quartos e área de serviço coberta.",
        purpose: "BUY",
        type: "HOUSE",
        status: "APPROVED",
        price: 295000,
        condoFee: 0,
        iptu: 65,
        area: 148,
        bedrooms: 3,
        bathrooms: 2,
        suites: 1,
        parkingSpaces: 2,
        address: "Rua São João, 412",
        neighborhood: "Cruz de Rebouças",
        city: "Igarassu",
        zipCode: "53625-210",
        latitude: -7.8542,
        longitude: -34.9108,
        images: JSON.stringify([
          "https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=80",
          "https://images.unsplash.com/photo-1583608205776-bfd35f0d9f83?auto=format&fit=crop&w=1200&q=80",
        ]),
        amenities: JSON.stringify(["Quintal", "Terraço", "Pet Friendly", "Cisterna"]),
        featured: false,
        ownerId: adminUser.id,
      },
      {
        code: "LIA-1011",
        title: "Lote Residencial em Condomínio — Igarassu",
        description:
          "Terreno plano pronto para construir em condomínio fechado às margens da rodovia para Nova Cruz, Igarassu. Infraestrutura completa com pavimentação, água, energia e clube privativo.",
        purpose: "BUY",
        type: "LAND",
        status: "APPROVED",
        price: 165000,
        condoFee: 240,
        iptu: 45,
        area: 250,
        bedrooms: 0,
        bathrooms: 0,
        suites: 0,
        parkingSpaces: 0,
        address: "Estrada de Nova Cruz, 1200",
        neighborhood: "Sítio Histórico / Nova Cruz",
        city: "Igarassu",
        zipCode: "53610-000",
        latitude: -7.8289,
        longitude: -34.8965,
        images: JSON.stringify([
          "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80",
        ]),
        amenities: JSON.stringify(["Condomínio Fechado", "Portaria 24h", "Área Verde", "Piscina"]),
        featured: false,
        ownerId: adminUser.id,
      },
      {
        code: "LIA-1012",
        title: "Casa Duplex no Centro de Abreu e Lima",
        description:
          "Imóvel residencial bem localizado no Centro de Abreu e Lima, próximo à Av. Duque de Caxias, bancos e comércio local. Excelente acabamento, varanda no pavimento superior e garagem para 2 carros.",
        purpose: "BUY",
        type: "HOUSE",
        status: "APPROVED",
        price: 340000,
        condoFee: 0,
        iptu: 75,
        area: 130,
        bedrooms: 3,
        bathrooms: 3,
        suites: 1,
        parkingSpaces: 2,
        address: "Avenida Duque de Caxias, 890",
        neighborhood: "Centro",
        city: "Abreu e Lima",
        zipCode: "53510-020",
        latitude: -7.9082,
        longitude: -34.9019,
        images: JSON.stringify([
          "https://images.unsplash.com/photo-1605276374104-dee2a0ed3cd6?auto=format&fit=crop&w=1200&q=80",
          "https://images.unsplash.com/photo-1512915922686-57c11dde9b6b?auto=format&fit=crop&w=1200&q=80",
        ]),
        amenities: JSON.stringify(["Varanda", "Quintal", "Pet Friendly", "Portão Eletrônico"]),
        featured: false,
        ownerId: adminUser.id,
      },
      {
        code: "LIA-1013",
        title: "Apartamento para Aluguel em Caetés I — Abreu e Lima",
        description:
          "Apartamento aconchegante para locação em Caetés I, próximo a paradas de ônibus, escolas e supermercados. Dois quartos amplos, sala bem iluminada e vaga de garagem.",
        purpose: "RENT",
        type: "APARTMENT",
        status: "APPROVED",
        price: 1250,
        condoFee: 180,
        iptu: 40,
        area: 54,
        bedrooms: 2,
        bathrooms: 1,
        suites: 0,
        parkingSpaces: 1,
        address: "Rua 14, 105 - Caetés I",
        neighborhood: "Caetés I",
        city: "Abreu e Lima",
        zipCode: "53530-140",
        latitude: -7.9165,
        longitude: -34.9182,
        images: JSON.stringify([
          "https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1200&q=80",
        ]),
        amenities: JSON.stringify(["Estacionamento", "Portaria", "Área de Serviço"]),
        featured: false,
        ownerId: adminUser.id,
      },
      {
        code: "LIA-1014",
        title: "Cobertura Duplex na Madalena (Captação Pendente)",
        description:
          "Imóvel enviado por proprietário pela área de captação para aprovação administrativa. Cobertura duplex na Madalena com terraço privativo e piscina.",
        purpose: "BUY",
        type: "PENTHOUSE",
        status: "PENDING",
        price: 1120000,
        condoFee: 1100,
        iptu: 350,
        area: 175,
        bedrooms: 3,
        bathrooms: 4,
        suites: 3,
        parkingSpaces: 3,
        address: "Rua Real da Torre, 1180",
        neighborhood: "Madalena",
        city: "Recife",
        zipCode: "50710-100",
        latitude: -8.0558,
        longitude: -34.9094,
        images: JSON.stringify([
          "https://images.unsplash.com/photo-1600607687644-c7171b42498f?auto=format&fit=crop&w=1200&q=80",
        ]),
        amenities: JSON.stringify(["Piscina Privativa", "Varanda Gourmet", "Elevador", "Portaria 24h"]),
        featured: false,
        ownerId: clientUser.id,
      },
    ];

    for (const prop of propertiesData) {
      await prisma.property.upsert({
        where: { code: prop.code },
        update: {},
        create: prop,
      });
    }
  }

  // 4. Notícias iniciais do Blog (Mercado PE e Construtoras)
  const blogCount = await prisma.blogPost.count();
  if (blogCount === 0) {
    const initialPosts = [
      {
        title: "Mercado imobiliário do Recife registra alta na procura por apartamentos compactos e studios",
        slug: "mercado-imobiliario-recife-alta-apartamentos-compactos",
        summary:
          "Levantamento aponta crescimento nos lançamentos voltados para moradia prática e investimento na Zona Norte e Boa Viagem.",
        content:
          "O mercado imobiliário da Região Metropolitana do Recife segue aquecido, com destaque para empreendimentos próximos a polos universitários, hospitais e corredores de mobilidade. Construtoras locais ampliam projetos com áreas compartilhadas, coworking e lavanderia.",
        imageUrl: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1000&q=80",
        sourceName: "ADEMI-PE",
        sourceUrl: "https://ademi-pe.com.br/",
        category: "Mercado Imobiliário",
        publishedAt: new Date(Date.now() - 86400000 * 1),
      },
      {
        title: "Litoral Norte de Pernambuco atrai novos condomínios clube entre Olinda, Paulista e Igarassu",
        slug: "litoral-norte-pe-atrai-novos-condominios-olinda-paulista-igarassu",
        summary:
          "Expansão urbana na RMR Norte impulsiona lançamentos residenciais com infraestrutura completa de lazer e acesso facilitado.",
        content:
          "Bairros como Casa Caiada, Janga, Pau Amarelo e áreas de expansão em Igarassu e Abreu e Lima consolidam-se como alternativas de excelente custo-benefício por metro quadrado na Grande Recife.",
        imageUrl: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=80",
        sourceName: "JC Online / NE10",
        sourceUrl: "https://jc.ne10.uol.com.br/economia",
        category: "Infraestrutura PE",
        publishedAt: new Date(Date.now() - 86400000 * 2),
      },
      {
        title: "Moura Dubeux destaca novos projetos residenciais e retrofit no Recife",
        slug: "moura-dubeux-destaca-novos-projetos-recife",
        summary:
          "Construtora pernambucana reforça portfólio com foco em sustentabilidade, eficiência energética e localização estratégica.",
        content:
          "A atuação de grandes incorporadoras nascidas em Pernambuco continua renovando o skyline da capital e atraindo investidores do Nordeste inteiro para empreendimentos de médio e alto padrão.",
        imageUrl: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1000&q=80",
        sourceName: "Moura Dubeux",
        sourceUrl: "https://www.mouradubeux.com.br/",
        category: "Construtoras PE",
        publishedAt: new Date(Date.now() - 86400000 * 3),
      },
      {
        title: "Rio Ave expande empreendimentos empresariais e residenciais em Boa Viagem e Ilha do Leite",
        slug: "rio-ave-expande-empreendimentos-recife",
        summary:
          "Grupo pernambucano investe em torres corporativas sustentáveis e residenciais integrados a serviços.",
        content:
          "Com foco em certificações ambientais e arquitetura contemporânea, os novos lançamentos buscam integrar moradia, trabalho e lazer em áreas centrais do Recife.",
        imageUrl: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1000&q=80",
        sourceName: "Rio Ave",
        sourceUrl: "https://www.rioave.com.br/",
        category: "Construtoras PE",
        publishedAt: new Date(Date.now() - 86400000 * 4),
      },
    ];

    for (const post of initialPosts) {
      await prisma.blogPost.upsert({
        where: { sourceUrl: post.sourceUrl },
        update: {},
        create: post,
      });
    }
  }
}
