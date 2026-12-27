// Campo de busca numa linha só. No celular o rótulo fica para o leitor de tela e o botão mostra a lupa; a partir de 1024 px, rótulo e
// texto "Buscar" aparecem. O nome acessível do campo e do botão é o mesmo nas duas larguras. Vai dentro de um formulário `GET`.
import { Icone } from "@/components/base/Icone";
import { classesBotao } from "@/components/estilos-botao";
import { CLASSES_CAMPO, CLASSES_ROTULO } from "@/components/estilos-campo";

export function CampoDeBusca({ id, nome, rotulo, dica, valor, maximo }: { id: string; nome: string; rotulo: string; dica: string; valor: string; maximo: number }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className={`${CLASSES_ROTULO} max-lg:sr-only`}>
        {rotulo}
      </label>
      <div className="flex gap-2">
        <input id={id} name={nome} type="search" defaultValue={valor} maxLength={maximo} autoComplete="off" placeholder={dica} className={`${CLASSES_CAMPO} min-w-0 flex-1`} />
        <button type="submit" className={`${classesBotao("secundario", "formulario")} !w-auto shrink-0 max-lg:!px-3.5`}>
          <Icone nome="lupa" tamanho={22} className="lg:hidden" />
          <span className="max-lg:sr-only">Buscar</span>
        </button>
      </div>
    </div>
  );
}
