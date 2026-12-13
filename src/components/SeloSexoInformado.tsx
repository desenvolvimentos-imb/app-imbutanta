// Selo "Sexo informado" / "Sexo não informado" (027). Mostra SÓ se foi informado, nunca o valor: quem gere já vê o sexo por outro caminho
// (lista do Louvor); aqui basta saber se a pessoa entra nas vagas da composição vocal. O sexo é informado pela própria pessoa.
import { Etiqueta } from "@/components/base/Etiqueta";

export function SeloSexoInformado({ informado }: { informado: boolean }) {
  return informado ? <Etiqueta icone="confirmar">Sexo informado</Etiqueta> : <Etiqueta tom="atencao" icone="ajuda">Sexo não informado</Etiqueta>;
}
