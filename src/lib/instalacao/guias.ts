// Os guias de instalação como DADOS (feature 025, RF-011 a RF-018 e RF-023). Uma tabela por combinação de sistema e navegador; a tela só desenha.
// Cada passo traz o nome exato do botão e o nome de um ícone desenhado (sem capturas de tela, que ficam desatualizadas).
import { IOS_MINIMO_FORA_DO_SAFARI, type Deteccao, type Navegador, type Sistema } from "./detectar";

export type IconeId = "compartilhar" | "tres_pontos" | "tres_linhas" | "adicionar_a_tela" | "instalar" | "abrir_no_navegador" | "icone_do_app";
export type Passo = { texto: string; botao?: string; icone?: IconeId };
export type NavegadorDeGuia = "chrome" | "safari" | "samsung" | "firefox" | "edge" | "opera";
export type SistemaDeGuia = "android" | "ios";

export const NOME_ICONE: Record<IconeId, string> = {
  compartilhar: "Compartilhar (quadrado com uma seta para cima)",
  tres_pontos: "Menu (três pontinhos)",
  tres_linhas: "Menu (três tracinhos)",
  adicionar_a_tela: "Adicionar (quadrado com um sinal de mais)",
  instalar: "Instalar (seta para baixo)",
  abrir_no_navegador: "Abrir no navegador (bússola)",
  icone_do_app: "Ícone IM Butantã",
};

/** Os pares que têm guia próprio (RF-014). Todos os outros caem no guia geral. */
export const COMBINACOES_ACEITAS: ReadonlyArray<{ sistema: SistemaDeGuia; navegador: NavegadorDeGuia }> = [
  { sistema: "android", navegador: "chrome" },
  { sistema: "android", navegador: "samsung" },
  { sistema: "android", navegador: "firefox" },
  { sistema: "android", navegador: "edge" },
  { sistema: "android", navegador: "opera" },
  { sistema: "ios", navegador: "safari" },
  { sistema: "ios", navegador: "chrome" },
  { sistema: "ios", navegador: "firefox" },
  { sistema: "ios", navegador: "edge" },
];

export const NOME_DO_NAVEGADOR: Record<NavegadorDeGuia, string> = { chrome: "Chrome", safari: "Safari", samsung: "Samsung Internet", firefox: "Firefox", edge: "Edge", opera: "Opera" };

const ABRIR_O_APP: Passo = { texto: "Abra o app pelo ícone novo na tela inicial. É essa abertura que confirma a instalação.", botao: "IM Butantã", icone: "icone_do_app" };

const PASSOS: Record<string, Passo[]> = {
  "ios-safari": [
    { texto: "Toque no botão Compartilhar, na barra do Safari (embaixo no iPhone, no alto no iPad).", botao: "Compartilhar", icone: "compartilhar" },
    { texto: "Role a lista e toque em Adicionar à Tela de Início.", botao: "Adicionar à Tela de Início", icone: "adicionar_a_tela" },
    { texto: "Toque em Adicionar, no canto de cima.", botao: "Adicionar" },
    ABRIR_O_APP,
  ],
  "ios-chrome": [
    { texto: "Toque no botão Compartilhar, ao lado do endereço, no alto da tela.", botao: "Compartilhar", icone: "compartilhar" },
    { texto: "Role a lista e toque em Adicionar à Tela de Início.", botao: "Adicionar à Tela de Início", icone: "adicionar_a_tela" },
    { texto: "Toque em Adicionar, no canto de cima.", botao: "Adicionar" },
    ABRIR_O_APP,
  ],
  "ios-firefox": [
    { texto: "Toque no menu, na barra do Firefox.", botao: "Menu", icone: "tres_linhas" },
    { texto: "Toque em Compartilhar e, na lista, em Adicionar à Tela de Início.", botao: "Adicionar à Tela de Início", icone: "compartilhar" },
    { texto: "Toque em Adicionar, no canto de cima.", botao: "Adicionar" },
    ABRIR_O_APP,
  ],
  "ios-edge": [
    { texto: "Toque no menu, na barra do Edge.", botao: "Menu", icone: "tres_pontos" },
    { texto: "Toque em Compartilhar e, na lista, em Adicionar à Tela de Início.", botao: "Adicionar à Tela de Início", icone: "compartilhar" },
    { texto: "Toque em Adicionar, no canto de cima.", botao: "Adicionar" },
    ABRIR_O_APP,
  ],
  "android-chrome": [
    { texto: "Toque no menu do Chrome, no canto de cima.", botao: "Menu", icone: "tres_pontos" },
    { texto: "Toque em Instalar app (em alguns aparelhos, Adicionar à tela inicial).", botao: "Instalar app", icone: "instalar" },
    { texto: "Confirme tocando em Instalar.", botao: "Instalar" },
    ABRIR_O_APP,
  ],
  "android-samsung": [
    { texto: "Toque no menu do Samsung Internet, no canto de baixo.", botao: "Menu", icone: "tres_linhas" },
    { texto: "Toque em Adicionar página a e escolha Tela inicial.", botao: "Tela inicial", icone: "adicionar_a_tela" },
    { texto: "Confirme tocando em Adicionar.", botao: "Adicionar" },
    ABRIR_O_APP,
  ],
  "android-firefox": [
    { texto: "Toque no menu do Firefox, no canto de cima ou de baixo.", botao: "Menu", icone: "tres_pontos" },
    { texto: "Toque em Instalar.", botao: "Instalar", icone: "instalar" },
    { texto: "Confirme tocando em Adicionar.", botao: "Adicionar" },
    ABRIR_O_APP,
  ],
  "android-edge": [
    { texto: "Toque no menu do Edge, na barra de baixo.", botao: "Menu", icone: "tres_pontos" },
    { texto: "Toque em Adicionar ao telefone (ou Instalar).", botao: "Adicionar ao telefone", icone: "adicionar_a_tela" },
    { texto: "Confirme tocando em Instalar.", botao: "Instalar" },
    ABRIR_O_APP,
  ],
  "android-opera": [
    { texto: "Toque no menu do Opera, no canto de baixo.", botao: "Menu", icone: "tres_pontos" },
    { texto: "Toque em Tela inicial (ou Adicionar à tela inicial).", botao: "Tela inicial", icone: "adicionar_a_tela" },
    { texto: "Confirme tocando em Adicionar.", botao: "Adicionar" },
    ABRIR_O_APP,
  ],
};

const PASSOS_GERAIS: Passo[] = [
  { texto: "Abra o menu do navegador (três pontinhos, três tracinhos ou o botão Compartilhar).", botao: "Menu", icone: "tres_pontos" },
  { texto: "Procure uma destas opções: Instalar app, Adicionar à tela inicial ou Adicionar à Tela de Início.", botao: "Instalar app", icone: "adicionar_a_tela" },
  { texto: "Confirme tocando em Instalar ou Adicionar.", botao: "Instalar" },
  ABRIR_O_APP,
];

const PASSOS_ABRIR_NO_NAVEGADOR: Passo[] = [
  { texto: "Toque nos três pontinhos ou no botão Compartilhar do aplicativo em que você está (WhatsApp, Instagram, Facebook...).", botao: "Menu", icone: "tres_pontos" },
  { texto: "Escolha Abrir no navegador (em alguns aplicativos: Abrir no Safari ou Abrir no Chrome).", botao: "Abrir no navegador", icone: "abrir_no_navegador" },
];

/** Navegadores que oferecem a janela de instalação com um toque (base Chromium). */
const INSTALA_COM_UM_TOQUE: ReadonlySet<NavegadorDeGuia> = new Set(["chrome", "edge", "samsung", "opera"]);

export type Causa = { id: "navegador_errado" | "versao_antiga" | "espaco" | "janela_recusada"; texto: string };
export type AlertaDoGuia = "embutido" | "ios_antigo" | "nao_reconhecido";

export type Guia = {
  /** "ios-safari", "android-chrome" ou "geral". */
  id: string;
  titulo: string;
  alerta: AlertaDoGuia | null;
  /** Passos de "abrir no navegador", só no navegador embutido. */
  passosAntes: Passo[];
  passos: Passo[];
  /** O navegador pode oferecer o botão "Instalar agora" (a tela confirma se o aviso chegou). */
  podeInstalarComUmToque: boolean;
  /** Mostrar o seletor "Não é o meu aparelho?". */
  comSeletor: boolean;
  geral: boolean;
  causas: Causa[];
};

const nomeDoAparelho = (sistema: SistemaDeGuia, tablet: boolean) => (sistema === "android" ? "Android" : tablet ? "iPad" : "iPhone");

function causasDe(sistema: SistemaDeGuia, navegador: NavegadorDeGuia | null): Causa[] {
  const correto = sistema === "ios" ? "Safari" : "Chrome";
  const causas: Causa[] = [
    { id: "navegador_errado", texto: `Foi usado um navegador que não cria o ícone. Tente de novo pelo ${correto}.` },
    { id: "versao_antiga", texto: "O sistema ou o navegador está desatualizado. Atualize pelo Ajustes (iPhone e iPad) ou pela loja de aplicativos (Android) e tente de novo." },
    { id: "espaco", texto: "Pode estar faltando espaço no aparelho. Libere um pouco de espaço e tente de novo." },
  ];
  if (navegador && INSTALA_COM_UM_TOQUE.has(navegador) && sistema === "android") {
    causas.push({ id: "janela_recusada", texto: "A janela de instalação foi recusada ou fechada. Toque em Instalar agora (ou repita os passos) e aceite." });
  }
  return causas;
}

function paraNavegadorDeGuia(n: Navegador): NavegadorDeGuia | null {
  return n === "chrome" || n === "safari" || n === "samsung" || n === "firefox" || n === "edge" || n === "opera" ? n : null;
}

function guiaEscolhido(sistema: SistemaDeGuia, navegador: NavegadorDeGuia, tablet: boolean, alerta: AlertaDoGuia | null, antes: Passo[]): Guia {
  return {
    id: `${sistema}-${navegador}`,
    titulo: `Instalar no ${nomeDoAparelho(sistema, tablet)}, pelo ${NOME_DO_NAVEGADOR[navegador]}`,
    alerta,
    passosAntes: antes,
    passos: PASSOS[`${sistema}-${navegador}`],
    podeInstalarComUmToque: sistema === "android" && INSTALA_COM_UM_TOQUE.has(navegador) && alerta === null,
    comSeletor: false,
    geral: false,
    causas: causasDe(sistema, navegador),
  };
}

function guiaGeral(alerta: AlertaDoGuia | null, sistema: Sistema): Guia {
  return {
    id: "geral",
    titulo: "Instalar o app",
    alerta,
    passosAntes: [],
    passos: PASSOS_GERAIS,
    podeInstalarComUmToque: false,
    comSeletor: true,
    geral: true,
    causas: causasDe(sistema === "ios" ? "ios" : "android", null),
  };
}

/** O guia certo para o que foi detectado (ou escolhido). Só faz sentido para celular e tablet. */
export function guiaPara(d: Pick<Deteccao, "aparelho" | "sistema" | "navegador" | "versaoIos" | "seguro">): Guia {
  const tablet = d.aparelho === "tablet";
  if (!d.seguro || (d.sistema !== "android" && d.sistema !== "ios")) return guiaGeral("nao_reconhecido", d.sistema);

  // Dentro de outro aplicativo: primeiro abrir no navegador do aparelho, depois os passos do navegador provável (Safari no iOS, Chrome no Android).
  if (d.navegador === "embutido") {
    const provavel: NavegadorDeGuia = d.sistema === "ios" ? "safari" : "chrome";
    return guiaEscolhido(d.sistema, provavel, tablet, "embutido", PASSOS_ABRIR_NO_NAVEGADOR);
  }
  const navegador = paraNavegadorDeGuia(d.navegador);
  if (!navegador || !COMBINACOES_ACEITAS.some((c) => c.sistema === d.sistema && c.navegador === navegador)) return guiaGeral("nao_reconhecido", d.sistema);

  // iOS antigo demais para instalar por Chrome, Firefox ou Edge: só o Safari instala.
  if (d.sistema === "ios" && navegador !== "safari" && d.versaoIos !== null && d.versaoIos < IOS_MINIMO_FORA_DO_SAFARI) {
    return guiaEscolhido("ios", "safari", tablet, "ios_antigo", []);
  }
  return guiaEscolhido(d.sistema, navegador, tablet, null, []);
}

/** O seletor "Não é o meu aparelho?": monta a detecção a partir da escolha da pessoa. */
export function deteccaoDaEscolha(sistema: SistemaDeGuia, navegador: NavegadorDeGuia, tablet: boolean): Pick<Deteccao, "aparelho" | "sistema" | "navegador" | "versaoIos" | "seguro"> {
  return { aparelho: tablet ? "tablet" : "celular", sistema, navegador, versaoIos: null, seguro: true };
}

export const NAVEGADORES_POR_SISTEMA: Record<SistemaDeGuia, NavegadorDeGuia[]> = {
  android: ["chrome", "samsung", "firefox", "edge", "opera"],
  ios: ["safari", "chrome", "firefox", "edge"],
};
