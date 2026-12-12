// Service worker MÍNIMO: serve para o navegador oferecer a instalação do app (PWA) e para receber os avisos no aparelho (Web Push).
// De propósito NÃO guarda páginas em cache: o app exige internet e páginas autenticadas
// em cache poderiam mostrar conteúdo a quem já saiu da conta.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (evento) => evento.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {
  // Sem interceptação: toda requisição vai direto à rede.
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
