import { useEffect, useState } from "react";

// nacionalidade em inglês (descrição da Wikipédia) -> código da bandeira
const PAISES: Record<string, string> = {
  Spanish: "es", French: "fr", English: "gb-eng", Brazilian: "br", Argentine: "ar", Portuguese: "pt",
  German: "de", Italian: "it", Dutch: "nl", Belgian: "be", Norwegian: "no", Egyptian: "eg",
  Moroccan: "ma", Uruguayan: "uy", Polish: "pl", Croatian: "hr", Canadian: "ca", Georgian: "ge",
  Nigerian: "ng", Turkish: "tr", Swedish: "se", Danish: "dk", Swiss: "ch", Austrian: "at",
  Ecuadorian: "ec", Colombian: "co", Ghanaian: "gh", Senegalese: "sn", Ivorian: "ci",
  Slovenian: "si", Slovak: "sk", Hungarian: "hu", Serbian: "rs", Ukrainian: "ua",
  Algerian: "dz", Cameroonian: "cm", Japanese: "jp", American: "us", Scottish: "gb-sct",
};

type Info = { foto?: string | undefined; pais?: string | undefined; pagina?: string | undefined };

const guardado = new Map<string, Promise<Info>>();
function buscar(nome: string): Promise<Info> {
  let p = guardado.get(nome);
  if (!p) {
    p = consultar(nome);
    guardado.set(nome, p);
    p.catch(() => guardado.delete(nome));
  }
  return p;
}
async function consultar(nome: string): Promise<Info> {
  const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(nome)}`);
  if (!r.ok) return {};
  const d = await r.json();
  const desc: string = d.description ?? "";
  if (!/football/i.test(desc)) return {}; // evita mostrar outra pessoa com o mesmo nome
  const gentilico = Object.keys(PAISES).find((p) => desc.includes(p));
  return {
    foto: d.thumbnail?.source,
    pais: gentilico ? PAISES[gentilico] : undefined,
    pagina: d.content_urls?.desktop?.page,
  };
}

const arquivo = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");

// Mostra public/escudos/<clube>.png; sem o arquivo, mostra as iniciais.
export function Escudo({ clube }: { clube: string }) {
  const [falhou, setFalhou] = useState(false);
  if (falhou)
    return (
      <span className="flex h-14 w-12 items-center justify-center rounded-b-full rounded-t-lg bg-slate-800 text-lg font-bold text-white">
        {clube.slice(0, 3).toUpperCase()}
      </span>
    );
  return <img src={`/escudos/${arquivo(clube)}.png`} alt={clube} onError={() => setFalhou(true)} className="h-14 w-14 object-contain" />;
}

export function Carta({ nome, nota, pos, clube }: { nome: string; nota: number; pos: string; clube: string }) {
  const [info, setInfo] = useState<Info>({});
  useEffect(() => {
    let vivo = true;
    setInfo({});
    buscar(nome).then((i) => vivo && setInfo(i)).catch(() => {});
    return () => { vivo = false; };
  }, [nome]);

  const fundo = nota >= 86 ? "from-yellow-100 to-yellow-400" : nota >= 80 ? "from-amber-50 to-amber-200" : "from-slate-50 to-slate-300";
  return (
    <div className={`mx-auto w-64 rounded-3xl bg-gradient-to-b p-4 shadow-xl ${fundo}`}>
      <div className="flex items-start justify-between">
        <div className="flex flex-col items-center gap-2">
          <b className="text-5xl leading-none">{nota}</b>
          <b className="text-xl">{pos}</b>
          {info.pais && <img src={`https://flagcdn.com/w80/${info.pais}.png`} alt="Seleção" className="w-12 rounded" />}
          <Escudo key={clube} clube={clube} />
        </div>
        {info.foto ? (
          <img src={info.foto} alt={nome} className="h-40 w-36 rounded-2xl object-cover object-top" />
        ) : (
          <span className="flex h-40 w-36 items-center justify-center text-7xl">👤</span>
        )}
      </div>
      <h2 className="mt-1 text-2xl font-bold">{nome}</h2>
      <p>{clube}</p>
      {info.pagina && (
        <a href={info.pagina} target="_blank" rel="noreferrer" className="text-sm underline">
          Foto e créditos: Wikipédia
        </a>
      )}
    </div>
  );
}

export function Foto({ nome }: { nome: string }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let vivo = true;
    setUrl(undefined);
    buscar(nome).then((i) => vivo && setUrl(i.foto)).catch(() => {});
    return () => { vivo = false; };
  }, [nome]);
  return url ? <img src={url} alt={nome} title="Foto: Wikipédia" /> : <span>👤</span>;
}
