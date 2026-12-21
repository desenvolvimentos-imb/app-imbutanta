// Proxy do Next.js (antigo "middleware"): roda antes de cada página.
// Aqui só fazemos a checagem rápida "tem login?". Quem decide o que cada situação/papel pode
// ver são os layouts de cada grupo de rotas e, de verdade, o banco (RLS).
import { NextResponse, type NextRequest } from "next/server";
import { renovarSessao } from "@/lib/supabase/proxy";
import { ehRotaPublicaDeAvisos } from "@/lib/avisos/url-publica";

// Rotas acessíveis sem login (RF-024). As telas de situação exigem login, mas não aprovação.
// "/privacidade" e "/termos" são páginas legais abertas a todos (exigidas pelo Google e pela LGPD).
const ROTAS_PUBLICAS = [
  "/entrar",
  "/cadastrar",
  "/recuperar-senha",
  "/redefinir-senha",
  "/privacidade",
  "/termos",
  "/auth",
  "/avisos-publicos",
  "/biblia-offline", // tela neutra da Bíblia sem internet (030, T044): sem dado de ninguém; o conteúdo vem do aparelho
];

const ehPublica = (caminho: string) =>
  ROTAS_PUBLICAS.some((r) => caminho === r || caminho.startsWith(`${r}/`));

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Página pública de avisos (feature 008): não exige login e NÃO renova a sessão. Quem está logado a
  // vê como visitante (as páginas usam um cliente sem cookies), então ler o login seria uma ida ao serviço
  // de autenticação à toa; e renovar a sessão pode gravar `Set-Cookie`, o que impediria o cache da imagem.
  if (ehRotaPublicaDeAvisos(pathname)) return NextResponse.next();

  // Envio de notificações ao aparelho (feature 015): quem chama é o agendador do banco, sem login nem cookie. Não redireciona para /entrar e não toca na sessão;
  // quem protege a rota é o segredo `SEGREDO_ENVIO_NOTIFICACOES` (sem ele, a própria rota responde 401).
  if (pathname === "/api/notificacoes/enviar") return NextResponse.next();

  const { resposta, usuario } = await renovarSessao(request);

  if (!usuario && !ehPublica(pathname)) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/entrar";
    destino.search = "";
    // Guarda a página que a pessoa tentava abrir para voltar a ela depois do login.
    if (pathname !== "/") destino.searchParams.set("voltar", pathname + search);

    const redirecionamento = NextResponse.redirect(destino);
    // Mantém cookies renovados (ex.: sessão expirada limpa) na resposta de redirecionamento.
    resposta.cookies.getAll().forEach((c) => redirecionamento.cookies.set(c));
    return redirecionamento;
  }

  return resposta;
}

export const config = {
  // Ignora arquivos estáticos, ícones, manifesto, service worker e os pacotes públicos da Bíblia (`/biblia/<pacote>/...`, sem texto pessoal);
  // a rota `/biblia` (sem barra) continua protegida.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/|logo/|biblia/|sw.js|manifest.webmanifest).*)"],
};
