// Service worker: instalação do app (PWA), avisos no aparelho (Web Push) e, desde a feature 030, cache dos arquivos PÚBLICOS da Bíblia.
// De propósito NÃO guarda páginas, RSC, respostas de ação nem nada com identidade: páginas autenticadas em cache poderiam mostrar
// conteúdo a quem já saiu da conta. Só entram no cache `GET` do mesmo domínio em `/biblia/` (pacotes estáticos sem texto pessoal),
// em `/_next/static/` (assets com hash) e em `/icons/`. Cabeçalho de autorização/Range ou resposta que não seja 200 não entra.
const CACHE_BIBLIA = "biblia-publico-v1";
const CACHE_ASSETS = "biblia-assets-v1";
const CACHES_ATUAIS = [CACHE_BIBLIA, CACHE_ASSETS];

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (evento) =>
  evento.waitUntil(
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith("biblia-") && !CACHES_ATUAIS.includes(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  ),
);

function cacheParaOCaminho(url) {
  if (url.pathname.startsWith("/biblia/")) return CACHE_BIBLIA;
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) return CACHE_ASSETS;
  return null;
}

self.addEventListener("fetch", (evento) => {
  const req = evento.request;
  if (req.method !== "GET" || req.mode === "navigate" || req.headers.has("authorization") || req.headers.has("range")) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const nome = cacheParaOCaminho(url);
  if (!nome) return;
  evento.respondWith(
    caches.open(nome).then(async (cache) => {
      const guardada = await cache.match(req);
      if (guardada) return guardada;
      const resposta = await fetch(req);
      if (resposta.status === 200 && resposta.type === "basic") cache.put(req, resposta.clone()).catch(() => undefined);
      return resposta;
    }),
  );
});

// Limpeza pedida pelo app (saída da conta, retirada do aceite): apaga os caches da Bíblia deste aparelho.
self.addEventListener("message", (evento) => {
  if (evento.data && evento.data.tipo === "limpar-biblia") {
    evento.waitUntil(caches.keys().then((nomes) => Promise.all(nomes.filter((n) => n.startsWith("biblia-")).map((n) => caches.delete(n)))));
  }
});

// Aviso no aparelho (feature 015). O texto é GENÉRICO (sem título, nome de pessoa nem de ministério): a tela de bloqueio pode ser vista por outras pessoas.
self.addEventListener("push", (evento) => {
  let dados = {};
  try {
    dados = evento.data ? evento.data.json() : {};
  } catch {
    dados = {};
  }
  const titulo = typeof dados.titulo === "string" && dados.titulo ? dados.titulo : "IM Butantã";
  const corpo = typeof dados.corpo === "string" ? dados.corpo : "Você tem um aviso novo";
  // Só caminho interno do app: qualquer outra coisa vira a tela de avisos.
  const url = typeof dados.url === "string" && /^\/[A-Za-z0-9/_-]*$/.test(dados.url) ? dados.url : "/notificacoes";
  const etiqueta = typeof dados.etiqueta === "string" ? dados.etiqueta : undefined;
  evento.waitUntil(
    self.registration.showNotification(titulo, {
      body: corpo,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: etiqueta,
      data: { url },
    }),
  );
});

self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  const url = (evento.notification.data && evento.notification.data.url) || "/notificacoes";
  evento.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((janelas) => {
      for (const janela of janelas) {
        if ("focus" in janela) {
          return janela.focus().then((focada) => ("navigate" in focada ? focada.navigate(url) : undefined));
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
