// O que cada plano libera. Fonte única para a tela de preços (/assinatura)
// e para a landing — mudou aqui, muda nas duas.
export const FREE = [
  "Vitrine de ativos e anúncios de imóveis",
  "Mapa de território com 1 camada por vez",
  "Certificar o seu imóvel e verificar certificados",
  "Cadastro, painel, propostas e contratos",
];

export const PRO = [
  "Cruzar várias camadas no mapa (temperatura, liquidez, demanda...) ao mesmo tempo",
  "Relatórios de território por região",
  "Valuation, comparáveis e ferramentas de inteligência",
  "Novas fontes de dados e leitura preditiva, conforme forem entrando",
];

// Camadas simultâneas no mapa para quem está no plano gratuito.
export const FREE_LAYER_LIMIT = 1;
