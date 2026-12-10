import type { Metadata } from "next";
import { PreferenciasDeAvisosForm } from "@/components/PreferenciasDeAvisos";
import { Pagina } from "@/components/padroes/Pagina";
import { exigirAcesso } from "@/lib/auth/sessao";
import { AtivarAvisosNoAparelho } from "@/components/AtivarAvisosNoAparelho";
import { lerPreferencias, listarAparelhos } from "@/lib/avisos/consultas";

export const metadata: Metadata = { title: "Preferências de avisos" };

// "Preferências de avisos": quais categorias avisar, no app e no aparelho, e o lembrete de escala. Gestão só aparece para quem decide (o banco devolve só o que cabe).
export default async function PaginaPreferenciasDeAvisos() {
  await exigirAcesso("/conta/avisos");
  const [preferencias, aparelhos] = await Promise.all([lerPreferencias(), listarAparelhos()]);
  return (
    <Pagina variante="leitura">
      <h1 className="text-[28px] leading-tight">Preferências de avisos</h1>
      <AtivarAvisosNoAparelho aparelhos={aparelhos} chavePublica={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""} />
      {/* A chave refaz o formulário quando a pessoa ativa ou remove um aparelho: "No aparelho" passa a valer ou deixa de valer. */}
      <PreferenciasDeAvisosForm key={String(preferencias.tem_aparelho)} inicial={preferencias} />
    </Pagina>
  );
}
