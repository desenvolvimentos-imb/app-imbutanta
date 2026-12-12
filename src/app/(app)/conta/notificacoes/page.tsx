import type { Metadata } from "next";
import { PreferenciasDeNotificacoesForm } from "@/components/PreferenciasDeNotificacoes";
import { Pagina } from "@/components/padroes/Pagina";
import { exigirAcesso } from "@/lib/auth/sessao";
import { AtivarNotificacoesNoAparelho } from "@/components/AtivarNotificacoesNoAparelho";
import { lerPreferencias, listarAparelhos } from "@/lib/notificacoes/consultas";

export const metadata: Metadata = { title: "Preferências de notificações" };

// "Preferências de notificações": como avisar em cada categoria (não notificar, só dentro do app, ou também notificação no celular) e o lembrete de escala. Gestão só aparece para quem decide (o banco devolve só o que cabe).
export default async function PaginaPreferenciasDeNotificacoes() {
  await exigirAcesso("/conta/notificacoes");
  const [preferencias, aparelhos] = await Promise.all([lerPreferencias(), listarAparelhos()]);
  return (
    <Pagina variante="leitura">
      <h1 className="text-[28px] leading-tight">Preferências de notificações</h1>
      <AtivarNotificacoesNoAparelho aparelhos={aparelhos} chavePublica={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""} />
      {/* A chave refaz o formulário quando a pessoa ativa ou remove um aparelho: a opção de notificação no celular passa a valer ou deixa de valer. */}
      <PreferenciasDeNotificacoesForm key={String(preferencias.tem_aparelho)} inicial={preferencias} />
    </Pagina>
  );
}
