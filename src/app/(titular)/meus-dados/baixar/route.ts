// Baixar a cópia dos dados (feature 014, ADR 0023). SÓ `POST`: o Next.js responde 405 para `GET`, então não existe endereço que, aberto por outra
// pessoa ou pré-carregado por um navegador, devolva o arquivo. A cópia é gerada na hora, na memória, e NUNCA é gravada (nem em disco, nem no storage).
//
// Ordem (research.md D9): confere o pedido, a pessoa e a entrada recente → lê os dados → monta o arquivo → registra a data (o banco confere de novo a
// entrada recente e o limite por hora) → responde. Qualquer erro antes do registro devolve a tela com a mensagem e não grava nada.
import { NextResponse } from "next/server";
import { gerarArquivoEstruturado } from "@/lib/meus-dados/arquivo-estruturado";
import { gerarArquivoLeitura } from "@/lib/meus-dados/arquivo-leitura";
import { formatoValido, lerMeusDados, registrarDownload, type FormatoCopia } from "@/lib/meus-dados/consultas";
import { montarDocumento } from "@/lib/meus-dados/documento";
import { lerSituacaoEntrada } from "@/lib/meus-dados/sessao-recente";
import { criarClienteServidor } from "@/lib/supabase/server";

const SEM_CACHE = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

/** O pedido veio de uma página deste mesmo site? Navegadores informam; quem chama de fora sem esses cabeçalhos é recusado. */
function pedidoDoMesmoSite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin" || site === "none";
  const origem = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origem || !host) return false;
  try {
    return new URL(origem).host === host;
  } catch {
    return false;
  }
}

const para = (request: Request, caminho: string) => NextResponse.redirect(new URL(caminho, request.url), 303);
const paraConfirmar = (request: Request, formato: FormatoCopia) => para(request, `/meus-dados/confirmar?formato=${formato}`);

/** Data local (São Paulo) como AAAA-MM-DD, para o nome do arquivo. */
function dataParaNome(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

const ARQUIVOS: Record<FormatoCopia, { extensao: string; tipo: string }> = {
  leitura: { extensao: "html", tipo: "text/html; charset=utf-8" },
  estruturado: { extensao: "json", tipo: "application/json; charset=utf-8" },
};

export async function POST(request: Request) {
  if (!pedidoDoMesmoSite(request)) return new NextResponse("Pedido recusado.", { status: 403, headers: SEM_CACHE });

  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new NextResponse("É preciso entrar para baixar seus dados.", { status: 401, headers: SEM_CACHE });

  const formato = (await request.formData().catch(() => null))?.get("formato");
  if (!formatoValido(formato)) return para(request, "/meus-dados?alerta=formato");

  // Sem entrada recente: a pessoa confirma que é ela (o banco confere de novo no registro, para o caso de esta checagem ser trocada).
  if (!(await lerSituacaoEntrada()).recente) return paraConfirmar(request, formato);

  let corpo: string;
  try {
    const agora = new Date();
    const doc = montarDocumento(await lerMeusDados());
    corpo = formato === "leitura" ? gerarArquivoLeitura(doc, agora.toISOString()) : gerarArquivoEstruturado(doc, agora.toISOString());
  } catch {
    // O detalhe técnico já foi para o log do servidor (sem o conteúdo); a pessoa recebe a mensagem em português e nada é gravado.
    return para(request, "/meus-dados?alerta=falha");
  }

  const registro = await registrarDownload(formato);
  if (registro.tipo === "entrada_antiga") return paraConfirmar(request, formato);
  if (registro.tipo === "limite") {
    return para(request, `/meus-dados?alerta=limite&limite=${registro.limite}&ate=${encodeURIComponent(registro.liberadoEm)}`);
  }
  if (registro.tipo === "falha") return para(request, "/meus-dados?alerta=falha");

  const { extensao, tipo } = ARQUIVOS[formato];
  return new NextResponse(corpo, {
    status: 200,
    headers: {
      ...SEM_CACHE,
      "Content-Type": tipo,
      "Content-Disposition": `attachment; filename="meus-dados-${dataParaNome(new Date())}.${extensao}"`,
    },
  });
}
