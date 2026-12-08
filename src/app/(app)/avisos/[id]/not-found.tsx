import Link from "next/link";
import { Pagina } from "@/components/padroes/Pagina";

// Aviso que não existe, é de outra pessoa ou já não está visível (conteúdo retirado, saída do ministério): a mesma tela para todos os casos,
// para não revelar se o aviso existe.
export default function AvisoNaoDisponivel() {
  return (
    <Pagina variante="estreita">
      <h1 className="text-2xl font-bold">Aviso não disponível</h1>
      <p className="text-lg">Este aviso não está mais disponível. O conteúdo pode ter sido retirado.</p>
      <Link href="/avisos" className="inline-flex min-h-12 items-center font-semibold underline">
        Voltar para os avisos
      </Link>
    </Pagina>
  );
}
