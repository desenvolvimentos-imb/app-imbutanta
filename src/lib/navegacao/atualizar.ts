// Auxiliar para ações que mudam pendências (responder escala, trocas, disponibilidade, decidir pedidos): faz o casco
// buscar as contagens de novo. Os `revalidatePath` por página das ações não atualizam o casco (indicadores da
// navegação e do menu), que mora no layout; por isso estas ações chamam esta função (tarefa T040 da funcionalidade 012).
import { revalidatePath } from "next/cache";

export function atualizarPendencias(): void {
  revalidatePath("/", "layout");
}
