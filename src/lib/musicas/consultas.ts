// Leituras do repertório (033), sempre por funções do banco. Quem não pode ver recebe nulo.
import { chamarCultos, UUID } from "@/lib/cultos/consultas";
import type { Biblioteca, DetalheDaMusica, MusicasDoCulto } from "./tipos";

export const listarMusicas = (busca = "", arquivadas = false, limite = 2000) =>
  chamarCultos<Biblioteca | null>("listar_musicas", { p_busca: busca, p_arquivadas: arquivadas, p_limite: limite });

export async function lerMusica(id: string): Promise<DetalheDaMusica | null> {
  return UUID.test(id) ? await chamarCultos<DetalheDaMusica | null>("ler_musica", { p_id: id }) : null;
}

export async function lerMusicasDoCulto(ocorrenciaId: string): Promise<MusicasDoCulto | null> {
  return UUID.test(ocorrenciaId) ? await chamarCultos<MusicasDoCulto | null>("ler_musicas_culto", { p_ocorrencia: ocorrenciaId }) : null;
}

export const cuidoDasMusicas = async () => (await chamarCultos<boolean | null>("cuido_das_musicas")) === true;
export const vejoAsMusicas = async () => (await chamarCultos<boolean | null>("vejo_as_musicas")) === true;
