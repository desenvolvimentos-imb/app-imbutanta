// Larguras usadas nas verificações de tela (specs/012-navegacao-layout-computador): celular, tablet em pé, computador e
// monitor grande. A altura só precisa ser razoável; o que se mede é a largura.
export const TAMANHOS = {
  celular: { width: 360, height: 780 },
  tablet: { width: 768, height: 1024 },
  computador: { width: 1280, height: 800 },
  monitorGrande: { width: 1920, height: 1080 },
} as const;
