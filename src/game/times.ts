// "Nome:força". A força é uma estimativa só para o jogo; ajuste como quiser.
const ler = (t: string) => t.split(",").map((s) => {
  const [nome, f] = s.split(":");
  return { nome: nome!, forca: Number(f) };
});

export const LIGAS = {
  Europa: ler("Real Madrid:90,Barcelona:89,Manchester City:89,Paris Saint-Germain:89,Liverpool:88,Bayern de Munique:88,Arsenal:88,Inter de Milão:86,Chelsea:85,Atlético de Madrid:85,Borussia Dortmund:83,Milan:83,Juventus:83,Napoli:84,Manchester United:83,Newcastle United:82,Tottenham:82,Bayer Leverkusen:83,Porto:80,Benfica:80"),
  Brasil: ler("Flamengo:84,Palmeiras:84,Cruzeiro:81,Botafogo:80,Atlético-MG:80,São Paulo:79,Corinthians:79,Fluminense:79,Grêmio:78,Internacional:78,Bahia:78,Vasco:77,Santos:77,Red Bull Bragantino:76,Athletico-PR:76,Fortaleza:75,Ceará:74,Vitória:74,Sport:73,Coritiba:74,Goiás:72,Chapecoense:72,Remo:71,Mirassol:76"),
  "Kings League": ler("Capim FC:80,Dendele FC:80,DesimpaiN:84,G3X FC:85,Fluxo FC:81,Furia FC:83,LOUD:80,Funkbol Clube:79,Nyvelados FC:79,FC Real Elite:78"),
  NBA: ler("Hawks:80,Celtics:86,Nets:74,Hornets:76,Bulls:77,Cavaliers:85,Mavericks:80,Nuggets:87,Pistons:85,Warriors:82,Rockets:86,Pacers:77,Clippers:80,Lakers:83,Grizzlies:77,Heat:80,Bucks:79,Timberwolves:84,Pelicans:75,Knicks:87,Thunder:90,Magic:82,76ers:81,Suns:79,Trail Blazers:78,Kings:75,Spurs:88,Raptors:80,Jazz:74,Wizards:73"),
};
export type Liga = keyof typeof LIGAS;

export const FUTSAL = ler("Magnus:86,Jaraguá:84,ACBF Carlos Barbosa:83,Joinville:83,Corinthians Futsal:82,Atlântico Erechim:82,Cascavel:81,Pato Futsal:80,Minas:79,Praia Clube:78,Umuarama:76,Campo Mourão:76");

export const FORMACOES_JOGO = {
  campo: ["4-4-2", "4-3-3", "3-5-2", "4-2-3-1", "3-4-3", "5-3-2"],
  kings: ["2-3-1", "3-2-1", "2-2-2", "3-1-2"],
  futsal: ["3-1", "2-2", "1-2-1", "4-0"],
  basquete: ["1-2-2", "2-1-2", "1-3-1", "3-2"],
};

// Transforma "4-3-3" em posições [x, y]; a primeira é o goleiro.
export function posicoes(formacao: string): number[][] {
  const linhas = formacao.split("-").map(Number).filter(Boolean);
  return [[50, 92], ...linhas.flatMap((n, i) => {
    const y = linhas.length === 1 ? 55 : 74 - (i * 56) / (linhas.length - 1);
    return Array.from({ length: n }, (_, k) => [((k + 0.5) * 100) / n, y]);
  })];
}
