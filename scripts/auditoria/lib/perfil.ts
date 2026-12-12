// Perfil de medição (contrato de medições, item 1). O MESMO perfil vale para a linha de base e para a
// medição final; se ele mudar, a comparação deixa de ser justa e o `comparar` se recusa a juntar as duas.
// Só a parte que não muda (celular e rede) está fixa aqui; versões, massa de dados e data entram
// de quem mede, para ficarem registradas no arquivo.

export type Rede = { descidaKbps: number; subidaKbps: number; latenciaMs: number };
export type Massa = { pessoas: number; ministerios: number; escalas: number; informativos: number };

export type Perfil = {
  dispositivo: string;
  rede: Rede;
  /** Fator de desaceleração da CPU (4 = quatro vezes mais lenta). */
  cpu: number;
  repeticoes: number;
  node: string;
  next: string;
  playwright: string;
  supabaseCli: string;
  massa: Massa;
  /** AAAA-MM-DD */
  data: string;
};

/**
 * "Conexão móvel comum": Pixel 7, rede de 1,6 Mbps de descida, 750 kbps de subida e 150 ms de ida e
 * volta, CPU 4× mais lenta (o mesmo que o preset "celular lento" do Lighthouse).
 */
export const PERFIL_PADRAO = {
  dispositivo: "Pixel 7",
  rede: { descidaKbps: 1600, subidaKbps: 750, latenciaMs: 150 },
  cpu: 4,
  repeticoes: 5,
} as const;

export type VariavelDoPerfil = Pick<Perfil, "node" | "next" | "playwright" | "supabaseCli" | "massa" | "data">;

export function criarPerfil(variavel: VariavelDoPerfil, repeticoes: number = PERFIL_PADRAO.repeticoes): Perfil {
  return {
    dispositivo: PERFIL_PADRAO.dispositivo,
    rede: { ...PERFIL_PADRAO.rede },
    cpu: PERFIL_PADRAO.cpu,
    repeticoes,
    ...variavel,
  };
}

export type DiferencasDePerfil = { bloqueantes: string[]; alertas: string[] };

const mostrar = (a: unknown, b: unknown) => `${String(a)} → ${String(b)}`;

/**
 * Bloqueantes: o que muda o resultado da medição (celular, rede, CPU, massa de dados). Avisos: o que
 * o relatório precisa registrar e decidir, como a versão do Next ou do Playwright ter mudado no
 * meio do caminho. A data sempre difere e por isso não entra.
 */
export function diferencasDePerfil(a: Perfil, b: Perfil): DiferencasDePerfil {
  const bloqueantes: string[] = [];
  const alertas: string[] = [];

  const bloqueante = (campo: string, x: unknown, y: unknown) => {
    if (x !== y) bloqueantes.push(`${campo}: ${mostrar(x, y)}`);
  };
  const alerta = (campo: string, x: unknown, y: unknown) => {
    if (x !== y) alertas.push(`${campo}: ${mostrar(x, y)}`);
  };

  bloqueante("dispositivo", a.dispositivo, b.dispositivo);
  bloqueante("rede.descidaKbps", a.rede.descidaKbps, b.rede.descidaKbps);
  bloqueante("rede.subidaKbps", a.rede.subidaKbps, b.rede.subidaKbps);
  bloqueante("rede.latenciaMs", a.rede.latenciaMs, b.rede.latenciaMs);
  bloqueante("cpu", a.cpu, b.cpu);
  bloqueante("massa.pessoas", a.massa.pessoas, b.massa.pessoas);
  bloqueante("massa.ministerios", a.massa.ministerios, b.massa.ministerios);
  bloqueante("massa.escalas", a.massa.escalas, b.massa.escalas);
  bloqueante("massa.informativos", a.massa.informativos, b.massa.informativos);

  alerta("repeticoes", a.repeticoes, b.repeticoes);
  alerta("node", a.node, b.node);
  alerta("next", a.next, b.next);
  alerta("playwright", a.playwright, b.playwright);
  alerta("supabaseCli", a.supabaseCli, b.supabaseCli);

  return { bloqueantes, alertas };
}

export function perfisIguais(a: Perfil, b: Perfil): boolean {
  return diferencasDePerfil(a, b).bloqueantes.length === 0;
}
