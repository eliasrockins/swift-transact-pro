import React, { useState, useEffect } from "react";
import { Lock, ArrowRight, Package, Calendar, Check, ShieldCheck } from "lucide-react";

// ============================================================================
// 🛠️ CONFIGURAÇÃO DA SIMULAÇÃO (EDITE APENAS AQUI QUANDO QUISER MUDAR A ROTA)
// ============================================================================
const DADOS_SIMULACAO = {
  codigo: "QN821533145BR",
  statusBadge: "Em transporte",
  etapaAtual: 3, // 1 = Liberação | 2 = Despacho | 3 = Em transporte | 4 = Entregue
  ultimaAtualizacao: "27 nov., 08h40",

  origem: {
    cidade: "São Paulo",
    uf: "SP",
    dataLiberacao: "24 nov.",
    horaLiberacao: "10h15",
    dataDespacho: "25 nov.",
    horaDespacho: "16h20",
  },

  paradaAtual: {
    cidade: "Promissão",
    uf: "SP",
    data: "27 nov.",
    hora: "08h40",
    tituloEvento: "Encomenda em transporte",
  },

  destino: {
    cidade: "Brasília",
    uf: "DF",
    previsaoEntrega: "Até 30 de novembro",
    previsaoCurta: "até 30 nov.",
  },
};
// ============================================================================

type EventKey = "transit" | "dispatch" | "release" | "destination";
type PointKey = "origin" | "transit" | "destination";

interface EventDetail {
  title: string;
  subtitle: string;
  point: PointKey;
}

const Rastreamento: React.FC = () => {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [accessInput, setAccessInput] = useState("");
  const [accessError, setAccessError] = useState("");

  const [trackingInput, setTrackingInput] = useState(DADOS_SIMULACAO.codigo);
  const [lookupError, setLookupError] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<EventKey>("transit");
  const [zoom, setZoom] = useState(1);

  // Evita que Google e outros buscadores indexem essa página oculta
  useEffect(() => {
    document.title = "Central de Rastreamento | CK Soluções";
    const metaRobots = document.createElement("meta");
    metaRobots.name = "robots";
    metaRobots.content = "noindex, nofollow";
    document.head.appendChild(metaRobots);

    return () => {
      document.head.removeChild(metaRobots);
    };
  }, []);

  const EVENT_DETAILS: Record<EventKey, EventDetail> = {
    transit: {
      title: DADOS_SIMULACAO.statusBadge,
      subtitle: `${DADOS_SIMULACAO.paradaAtual.cidade}, ${DADOS_SIMULACAO.paradaAtual.uf} · ${DADOS_SIMULACAO.paradaAtual.data}, ${DADOS_SIMULACAO.paradaAtual.hora}`,
      point: "transit",
    },
    dispatch: {
      title: "Pedido despachado",
      subtitle: `${DADOS_SIMULACAO.origem.cidade}, ${DADOS_SIMULACAO.origem.uf} · ${DADOS_SIMULACAO.origem.dataDespacho}, ${DADOS_SIMULACAO.origem.horaDespacho}`,
      point: "origin",
    },
    release: {
      title: "Pedido liberado",
      subtitle: `${DADOS_SIMULACAO.origem.cidade}, ${DADOS_SIMULACAO.origem.uf} · ${DADOS_SIMULACAO.origem.dataLiberacao}, ${DADOS_SIMULACAO.origem.horaLiberacao}`,
      point: "origin",
    },
    destination: {
      title: "Destino previsto",
      subtitle: `${DADOS_SIMULACAO.destino.cidade}, ${DADOS_SIMULACAO.destino.uf} · ${DADOS_SIMULACAO.destino.previsaoCurta}`,
      point: "destination",
    },
  };

  // Calcula largura da barra verde de acordo com etapaAtual (1 a 4)
  const progressWidthMap: Record<number, string> = {
    1: "0%",
    2: "25%",
    3: "50%",
    4: "75%",
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (accessInput.trim().toUpperCase() === DADOS_SIMULACAO.codigo.toUpperCase()) {
      setIsUnlocked(true);
      setAccessError("");
    } else {
      setAccessError("Código inválido. Verifique e tente novamente.");
    }
  };

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = trackingInput.trim().toUpperCase() === DADOS_SIMULACAO.codigo.toUpperCase();
    if (!ok) {
      setLookupError(`Código não encontrado. Tente ${DADOS_SIMULACAO.codigo}.`);
    } else {
      setLookupError("");
      setZoom(1);
      setSelectedEvent("transit");
    }
  };

  const handleZoom = (delta: number) => {
    setZoom((prev) => Math.max(1, Math.min(2, Number((prev + delta).toFixed(2)))));
  };

  const activeDetail = EVENT_DETAILS[selectedEvent];

  // TELA DE BLOQUEIO (EXIBIDA ANTES DE DIGITAR O CÓDIGO)
  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-[#f5f8f6] text-[#18332b] flex flex-col justify-between font-sans">
        <header className="bg-white border-b border-[#e3eae6]">
          <div className="max-w-[1100px] mx-auto px-6 py-4 flex items-center justify-between">
            <div className="font-extrabold text-[19px] tracking-tight flex items-center gap-2.5">
              <span className="w-8 h-8 bg-[#137b55] text-white rounded-[10px] grid place-items-center">
                <Package className="w-4 h-4" />
              </span>
              CK Soluções
            </div>
            <small className="text-[#66766e] text-xs">Acesso restrito</small>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-md bg-white border border-[#e3eae6] rounded-2xl p-7 shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-[#eaf6ee] border border-[#d7ebde] text-[#137b55] grid place-items-center mb-5">
              <Lock className="w-5 h-5" />
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[#18332b] mb-1.5">
              Área de Rastreamento
            </h1>
            <p className="text-sm text-[#66766e] mb-6">
              Esta página é exclusiva. Insira o código de rastreamento fornecido pela nossa equipe para visualizar o trajeto.
            </p>

            <form onSubmit={handleUnlock} className="space-y-4">
              <div>
                <label
                  htmlFor="access-code"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#66766e] mb-1.5"
                >
                  Código de acesso
                </label>
                <input
                  id="access-code"
                  type="text"
                  value={accessInput}
                  onChange={(e) => setAccessInput(e.target.value)}
                  placeholder="Digite o código de rastreio"
                  required
                  className="w-full border border-[#d7e1db] rounded-[9px] bg-white px-3.5 py-2.5 text-sm text-[#18332b] uppercase focus:outline-none focus:ring-2 focus:ring-[#8bceb1]"
                />
              </div>

              {accessError && (
                <p className="text-xs text-[#ab472e] font-medium" role="alert">
                  {accessError}
                </p>
              )}

              <button
                type="submit"
                className="w-full bg-[#137b55] hover:brightness-95 text-white font-semibold text-sm py-2.5 px-4 rounded-[9px] flex items-center justify-center gap-2 transition"
              >
                Acessar rastreamento
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-[#e3eae6] flex items-center gap-2 text-xs text-[#66766e]">
              <ShieldCheck className="w-4 h-4 text-[#137b55] shrink-0" />
              <span>Ambiente protegido · CK Soluções</span>
            </div>
          </div>
        </main>

        <footer className="pb-5 text-center text-[11px] text-[#829187]">
          CK Soluções · Acompanhamento de pedidos
        </footer>
      </div>
    );
  }

  // TELA PRINCIPAL DE RASTREAMENTO (LIBERADA APÓS O CÓDIGO)
  return (
    <div className="min-h-screen bg-[#f5f8f6] text-[#18332b] font-sans">
      <header className="bg-white border-b border-[#e3eae6]">
        <div className="max-w-[1100px] mx-auto px-4 md:px-7 py-4 md:py-5 flex items-center justify-between">
          <div className="font-extrabold text-[19px] tracking-tight flex items-center gap-2.5">
            <span className="w-8 h-8 bg-[#137b55] text-white rounded-[10px] grid place-items-center">
              <Package className="w-4 h-4" />
            </span>
            CK Soluções
          </div>
          <small className="text-[#66766e] text-xs md:text-sm">Central de rastreamento</small>
        </div>
      </header>

      <main className="max-w-[1100px] mx-auto px-4 md:px-7 pt-6 md:pt-7 pb-9">
        {/* Topo + Busca */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-5 mb-6">
          <div>
            <h1 className="text-[27px] md:text-[36px] font-bold tracking-tight leading-tight mb-1">
              Acompanhe seu pedido
            </h1>
            <p className="text-[#66766e] text-sm md:text-[15px]">
              Veja o caminho da sua encomenda até você.
            </p>
          </div>

          <form onSubmit={handleTrackSubmit} className="flex gap-2 items-center flex-wrap">
            <input
              aria-label="Código de rastreio"
              value={trackingInput}
              onChange={(e) => setTrackingInput(e.target.value)}
              required
              className="border border-[#d7e1db] rounded-[9px] bg-white px-3 py-2.5 w-[180px] text-[#18332b] text-[13px] uppercase focus:outline-none focus:ring-2 focus:ring-[#8bceb1]"
            />
            <button
              type="submit"
              className="cursor-pointer rounded-[9px] bg-[#137b55] hover:brightness-95 text-white font-semibold px-4 py-2.5 text-[13px] transition"
            >
              Rastrear pedido
            </button>
          </form>
        </div>

        {lookupError && (
          <p className="text-xs text-[#ab472e] mb-3" role="status">
            {lookupError}
          </p>
        )}

        {/* Resumo + Barra de Progresso */}
        <section className="bg-white border border-[#e3eae6] rounded-2xl shadow-sm p-4 md:px-6 md:py-5 mb-4">
          <div className="flex justify-between items-start md:items-center gap-3">
            <div>
              <div className="text-[11px] tracking-[1.2px] font-bold uppercase text-[#66766e]">
                Código de rastreio
              </div>
              <div className="text-[15px] font-bold mt-0.5">{DADOS_SIMULACAO.codigo}</div>
            </div>
            <div className="inline-flex items-center gap-2 text-[#137b55] bg-[#eaf6ee] border border-[#d7ebde] px-3 py-1.5 rounded-full text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-[#1d9b62]" />
              {DADOS_SIMULACAO.statusBadge}
            </div>
          </div>

          {/* 4 Etapas Dinâmicas */}
          <div className="grid grid-cols-4 relative mt-5 md:mt-6" aria-label="Progresso da encomenda">
            <div className="h-[3px] bg-[#e3ebe6] absolute left-[12.5%] right-[12.5%] top-[16px]" />
            <div
              className="h-[3px] bg-[#29a36c] absolute left-[12.5%] top-[16px] transition-all duration-300"
              style={{ width: progressWidthMap[DADOS_SIMULACAO.etapaAtual] || "50%" }}
            />

            {/* Etapa 1: Liberação */}
            <div className="z-10 text-center">
              <div
                className={`mx-auto mb-2 w-[35px] h-[35px] rounded-full border-[3px] border-white grid place-items-center font-extrabold text-sm ${
                  DADOS_SIMULACAO.etapaAtual > 1
                    ? "bg-[#1d9962] text-white"
                    : "bg-[#e1f4e9] ring-2 ring-[#35a66f] text-[#11794d]"
                }`}
              >
                {DADOS_SIMULACAO.etapaAtual > 1 ? <Check className="w-4 h-4 stroke-[3]" /> : "●"}
              </div>
              <b className="block text-[11px] md:text-[13px]">Liberação</b>
              <small className="text-[#66766e] text-[10px] md:text-[11px]">
                {DADOS_SIMULACAO.origem.dataLiberacao}
              </small>
            </div>

            {/* Etapa 2: Despacho */}
            <div className="z-10 text-center">
              <div
                className={`mx-auto mb-2 w-[35px] h-[35px] rounded-full border-[3px] border-white grid place-items-center font-extrabold text-sm ${
                  DADOS_SIMULACAO.etapaAtual > 2
                    ? "bg-[#1d9962] text-white"
                    : DADOS_SIMULACAO.etapaAtual === 2
                    ? "bg-[#e1f4e9] ring-2 ring-[#35a66f] text-[#11794d]"
                    : "bg-[#eaf0ec] text-[#86938c]"
                }`}
              >
                {DADOS_SIMULACAO.etapaAtual > 2 ? (
                  <Check className="w-4 h-4 stroke-[3]" />
                ) : DADOS_SIMULACAO.etapaAtual === 2 ? (
                  "●"
                ) : (
                  "2"
                )}
              </div>
              <b className="block text-[11px] md:text-[13px]">Despacho</b>
              <small className="text-[#66766e] text-[10px] md:text-[11px]">
                {DADOS_SIMULACAO.origem.dataDespacho}
              </small>
            </div>

            {/* Etapa 3: Em transporte */}
            <div className="z-10 text-center" aria-current={DADOS_SIMULACAO.etapaAtual === 3 ? "step" : undefined}>
              <div
                className={`mx-auto mb-2 w-[35px] h-[35px] rounded-full border-[3px] border-white grid place-items-center font-extrabold text-xs ${
                  DADOS_SIMULACAO.etapaAtual > 3
                    ? "bg-[#1d9962] text-white"
                    : DADOS_SIMULACAO.etapaAtual === 3
                    ? "bg-[#e1f4e9] ring-2 ring-[#35a66f] text-[#11794d]"
                    : "bg-[#eaf0ec] text-[#86938c]"
                }`}
              >
                {DADOS_SIMULACAO.etapaAtual > 3 ? (
                  <Check className="w-4 h-4 stroke-[3]" />
                ) : DADOS_SIMULACAO.etapaAtual === 3 ? (
                  "●"
                ) : (
                  "3"
                )}
              </div>
              <b
                className={`block text-[11px] md:text-[13px] ${
                  DADOS_SIMULACAO.etapaAtual === 3 ? "text-[#137b55]" : ""
                }`}
              >
                Em transporte
              </b>
              <small className="text-[#66766e] text-[10px] md:text-[11px]">
                {DADOS_SIMULACAO.paradaAtual.data}
              </small>
            </div>

            {/* Etapa 4: Entrega */}
            <div className="z-10 text-center">
              <div
                className={`mx-auto mb-2 w-[35px] h-[35px] rounded-full border-[3px] border-white grid place-items-center font-extrabold text-xs ${
                  DADOS_SIMULACAO.etapaAtual === 4
                    ? "bg-[#1d9962] text-white"
                    : "bg-[#eaf0ec] text-[#86938c]"
                }`}
              >
                {DADOS_SIMULACAO.etapaAtual === 4 ? <Check className="w-4 h-4 stroke-[3]" /> : "4"}
              </div>
              <b
                className={`block text-[11px] md:text-[13px] ${
                  DADOS_SIMULACAO.etapaAtual === 4 ? "text-[#137b55]" : "text-[#89958e]"
                }`}
              >
                Entrega
              </b>
              <small className="text-[#66766e] text-[10px] md:text-[11px]">
                {DADOS_SIMULACAO.etapaAtual === 4 ? "Concluída" : "Em breve"}
              </small>
            </div>
          </div>
        </section>

        {/* Grid Mapa + Histórico */}
        <div className="grid grid-cols-1 md:grid-cols-[1.55fr_1fr] gap-4">
          {/* Painel do Mapa */}
          <section className="bg-white border border-[#e3eae6] rounded-2xl shadow-sm flex flex-col justify-between">
            <div className="px-5 pt-4 pb-3.5 flex items-center justify-between gap-2.5">
              <div>
                <h2 className="text-[18px] font-bold tracking-tight">Caminho da encomenda</h2>
                <p className="text-xs text-[#66766e] mt-0.5">
                  {DADOS_SIMULACAO.origem.cidade}, {DADOS_SIMULACAO.origem.uf} →{" "}
                  {DADOS_SIMULACAO.destino.cidade}, {DADOS_SIMULACAO.destino.uf}
                </p>
              </div>
              <span className="text-[11px] tracking-[1.2px] font-bold uppercase text-[#66766e]">
                Rota estimada
              </span>
            </div>

            <div className="relative overflow-hidden bg-[#edf1ea] h-[270px] md:h-[305px] mx-3 rounded-xl">
              <svg
                viewBox="0 0 600 330"
                role="group"
                aria-label="Mapa esquemático da rota"
                preserveAspectRatio="xMidYMid slice"
                className="block w-full h-full"
              >
                <defs>
                  <pattern id="terrain" width="24" height="24" patternUnits="userSpaceOnUse">
                    <circle cx="4" cy="4" r=".7" fill="#dce5d8" />
                  </pattern>
                </defs>
                <g transform={`translate(${300 * (1 - zoom)} ${155 * (1 - zoom)}) scale(${zoom})`}>
                  <rect width="600" height="330" fill="#edf1e8" />
                  <rect width="600" height="330" fill="url(#terrain)" />
                  <path
                    d="M0 0H175L158 55 187 109 145 162 76 183 0 154ZM0 257L84 228 135 249 180 330H0ZM359 0L422 37 479 19 600 42V0ZM489 184L541 161 600 183V330H480L452 273Z"
                    fill="#dce9d8"
                  />
                  <path d="M600 244L570 254 551 285 514 301 484 330H600Z" fill="#c7e2e8" />
                  <g stroke="#d4dcd0" fill="none" strokeWidth="1.2">
                    <path
                      d="M0 108L121 102 198 135 279 126 343 104 422 105 600 72M0 216L101 201 162 217 264 190 334 215 435 196 600 209M80 0L99 83 86 156 120 226 110 330M284 0L265 77 279 126 253 198 289 330M466 0L447 63 478 126 435 196 459 264 432 330"
                      strokeDasharray="4 4"
                    />
                  </g>
                  <g stroke="#fff" fill="none" strokeLinecap="round" strokeWidth="5">
                    <path d="M-10 282L99 253 171 266 226 245 300 252 382 210 477 216 610 184" />
                    <path d="M100 -10L154 57 164 120 224 169 226 245 268 330" />
                    <path d="M340 -10L329 67 357 121 304 166 300 252 343 330" />
                    <path d="M550 -10L485 66 436 82 357 121 304 166 224 169 135 183 -10 165" />
                    <path d="M70 330L171 266 224 169 251 103 329 67 390 -10" />
                  </g>
                  <g fontSize="11" fill="#8a9d8a" fontWeight="600" letterSpacing="1.4">
                    <text x="61" y="77">MATO GROSSO</text>
                    <text x="237" y="42">GOIÁS</text>
                    <text x="401" y="157">MINAS GERAIS</text>
                    <text x="93" y="307">PARANÁ</text>
                    <text x="316" y="293">SÃO PAULO</text>
                  </g>
                  <g fill="#879487" fontSize="10">
                    <text x="198" y="96">Goiânia</text>
                    <text x="438" y="230">Belo Horizonte</text>
                    <text x="90" y="235">Campo Grande</text>
                    <text x="324" y="233">Ribeirão Preto</text>
                  </g>

                  {/* Trecho percorrido */}
                  <path
                    d="M226 270 Q241 240 225 214 T242 167 Q258 135 300 124"
                    stroke="white"
                    strokeWidth="9"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <path
                    d="M226 270 Q241 240 225 214 T242 167 Q258 135 300 124"
                    stroke="#24955f"
                    strokeWidth="5"
                    fill="none"
                    strokeLinecap="round"
                  />
                  {/* Próximo trecho */}
                  <path
                    d="M300 124 Q327 107 337 85 T371 49"
                    stroke="#779584"
                    strokeWidth="4"
                    fill="none"
                    strokeDasharray="7 8"
                    strokeLinecap="round"
                  />

                  {/* Pino Origem */}
                  <g
                    className="cursor-pointer outline-none"
                    tabIndex={0}
                    role="button"
                    aria-label={`Origem: ${DADOS_SIMULACAO.origem.cidade}`}
                    onClick={() => setSelectedEvent("dispatch")}
                    transform="translate(226 270)"
                  >
                    <circle
                      r="19"
                      fill="#2c9e6630"
                      className={`transition-opacity duration-200 ${
                        activeDetail.point === "origin" ? "opacity-100" : "opacity-0"
                      }`}
                    />
                    <circle r="10" fill="white" stroke="#24955f" strokeWidth="3" />
                    <circle r="4" fill="#24955f" />
                    <text x="-13" y="22" textAnchor="end" fill="#344a3c" fontSize="12" fontWeight="700">
                      {DADOS_SIMULACAO.origem.cidade}
                    </text>
                  </g>

                  {/* Pino Trânsito / Parada Atual */}
                  <g
                    className="cursor-pointer outline-none"
                    tabIndex={0}
                    role="button"
                    aria-label={`Último registro: ${DADOS_SIMULACAO.paradaAtual.cidade}`}
                    onClick={() => setSelectedEvent("transit")}
                    transform="translate(300 124)"
                  >
                    <circle
                      r="27"
                      fill="#2c9e6630"
                      className={`transition-opacity duration-200 ${
                        activeDetail.point === "transit" ? "opacity-100" : "opacity-0"
                      }`}
                    />
                    <circle r="17" fill="#137b55" stroke="white" strokeWidth="3" />
                    <g fill="none" stroke="white" strokeWidth="1.5" strokeLinejoin="round">
                      <path d="M-9 -6h11V4h-11zM2 -3h5l3 4v3H2" />
                      <circle cx="-5" cy="5" r="2" fill="#137b55" />
                      <circle cx="7" cy="5" r="2" fill="#137b55" />
                    </g>
                    <text x="-22" y="-10" textAnchor="end" fill="#344a3c" fontSize="12" fontWeight="700">
                      {DADOS_SIMULACAO.paradaAtual.cidade}
                    </text>
                  </g>

                  {/* Pino Destino */}
                  <g
                    className="cursor-pointer outline-none"
                    tabIndex={0}
                    role="button"
                    aria-label={`Destino: ${DADOS_SIMULACAO.destino.cidade}`}
                    onClick={() => setSelectedEvent("destination")}
                    transform="translate(371 49)"
                  >
                    <circle
                      r="20"
                      fill="#2c9e6630"
                      className={`transition-opacity duration-200 ${
                        activeDetail.point === "destination" ? "opacity-100" : "opacity-0"
                      }`}
                    />
                    <path
                      d="M0 12S-11-1-11-7a11 11 0 0 1 22 0C11-1 0 12 0 12"
                      fill="#43584c"
                      stroke="white"
                      strokeWidth="2"
                    />
                    <circle cy="-7" r="3.5" fill="white" />
                    <text x="18" y="-6" fill="#344a3c" fontSize="12" fontWeight="700">
                      {DADOS_SIMULACAO.destino.cidade}
                    </text>
                  </g>
                </g>
              </svg>

              {/* Popup flutuante */}
              <div
                aria-live="polite"
                className="absolute left-[50%] md:left-[51%] top-[8%] md:top-[9%] bg-white border border-[#dce8df] rounded-[10px] px-3 py-2 shadow-md pointer-events-none max-w-[45%] text-[11px]"
              >
                <strong className="block text-[#137b55] text-[13px]">{activeDetail.title}</strong>
                <span className="text-[#66766e]">{activeDetail.subtitle}</span>
              </div>

              {/* Controles de Zoom */}
              <div className="absolute right-3 top-3 grid gap-1">
                <button
                  type="button"
                  onClick={() => handleZoom(0.25)}
                  aria-label="Ampliar mapa"
                  className="w-[34px] h-[34px] rounded-[9px] bg-white text-[#18332b] shadow text-xl grid place-items-center hover:brightness-95"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => handleZoom(-0.25)}
                  aria-label="Reduzir mapa"
                  className="w-[34px] h-[34px] rounded-[9px] bg-white text-[#18332b] shadow text-xl grid place-items-center hover:brightness-95"
                >
                  −
                </button>
              </div>

              <div className="absolute bottom-2.5 left-2.5 text-[10px] px-2 py-1 bg-white/90 rounded-[5px] text-[#5f7266]">
                Mapa ilustrativo · sem GPS ao vivo
              </div>
            </div>

            <div className="flex justify-between items-center gap-2.5 px-5 py-3.5">
              <div className="flex gap-3 flex-wrap text-[11px] text-[#66766e]">
                <span className="flex items-center gap-1.5">
                  <i className="w-5 border-t-[3px] border-[#23945f] inline-block" />
                  Trecho percorrido
                </span>
                <span className="flex items-center gap-1.5">
                  <i className="w-5 border-t-[3px] border-dashed border-[#82978a] inline-block" />
                  Próximo trecho
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setSelectedEvent("transit");
                }}
                className="text-[#137b55] font-semibold text-xs hover:underline"
              >
                Ver rota completa
              </button>
            </div>
          </section>

          {/* Painel de Histórico */}
          <section className="bg-white border border-[#e3eae6] rounded-2xl shadow-sm flex flex-col justify-between">
            <div>
              <div className="px-5 pt-4 pb-3.5">
                <h2 className="text-[18px] font-bold tracking-tight">Histórico de movimentações</h2>
                <p className="text-xs text-[#66766e] mt-0.5">
                  Última atualização: {DADOS_SIMULACAO.ultimaAtualizacao}
                </p>
              </div>

              <div className="px-3.5 pb-2.5 space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedEvent("transit")}
                  aria-pressed={selectedEvent === "transit"}
                  className={`w-full grid grid-cols-[30px_1fr] text-left gap-2.5 px-2 py-3 relative rounded-[10px] transition ${
                    selectedEvent === "transit" ? "bg-[#f0f7f2]" : "hover:bg-[#f0f7f2]"
                  }`}
                >
                  <span className="absolute top-[40px] bottom-[-12px] left-[21px] border-l border-[#d9e6dd]" />
                  <span
                    className={`w-[29px] h-[29px] rounded-full grid place-items-center z-10 font-bold text-xs ${
                      selectedEvent === "transit"
                        ? "bg-[#137b55] text-white"
                        : "bg-[#eef3ef] text-[#739082]"
                    }`}
                  >
                    ↗
                  </span>
                  <span>
                    <b className="block text-[13px] leading-snug">
                      {DADOS_SIMULACAO.paradaAtual.tituloEvento}
                    </b>
                    <small className="block text-[#436552] text-[11px] mt-0.5">
                      {DADOS_SIMULACAO.paradaAtual.cidade}, {DADOS_SIMULACAO.paradaAtual.uf}
                    </small>
                    <small className="block text-[#66766e] text-[11px] mt-0.5">
                      {DADOS_SIMULACAO.paradaAtual.data} · {DADOS_SIMULACAO.paradaAtual.hora}
                    </small>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedEvent("dispatch")}
                  aria-pressed={selectedEvent === "dispatch"}
                  className={`w-full grid grid-cols-[30px_1fr] text-left gap-2.5 px-2 py-3 relative rounded-[10px] transition ${
                    selectedEvent === "dispatch" ? "bg-[#f0f7f2]" : "hover:bg-[#f0f7f2]"
                  }`}
                >
                  <span className="absolute top-[40px] bottom-[-12px] left-[21px] border-l border-[#d9e6dd]" />
                  <span
                    className={`w-[29px] h-[29px] rounded-full grid place-items-center z-10 font-bold text-xs ${
                      selectedEvent === "dispatch"
                        ? "bg-[#137b55] text-white"
                        : "bg-[#eef3ef] text-[#739082]"
                    }`}
                  >
                    ✓
                  </span>
                  <span>
                    <b className="block text-[13px] leading-snug">Pedido despachado</b>
                    <small className="block text-[#436552] text-[11px] mt-0.5">
                      {DADOS_SIMULACAO.origem.cidade}, {DADOS_SIMULACAO.origem.uf}
                    </small>
                    <small className="block text-[#66766e] text-[11px] mt-0.5">
                      {DADOS_SIMULACAO.origem.dataDespacho} · {DADOS_SIMULACAO.origem.horaDespacho}
                    </small>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedEvent("release")}
                  aria-pressed={selectedEvent === "release"}
                  className={`w-full grid grid-cols-[30px_1fr] text-left gap-2.5 px-2 py-3 relative rounded-[10px] transition ${
                    selectedEvent === "release" ? "bg-[#f0f7f2]" : "hover:bg-[#f0f7f2]"
                  }`}
                >
                  <span
                    className={`w-[29px] h-[29px] rounded-full grid place-items-center z-10 font-bold text-xs ${
                      selectedEvent === "release"
                        ? "bg-[#137b55] text-white"
                        : "bg-[#eef3ef] text-[#739082]"
                    }`}
                  >
                    ✓
                  </span>
                  <span>
                    <b className="block text-[13px] leading-snug">Pedido liberado para envio</b>
                    <small className="block text-[#436552] text-[11px] mt-0.5">
                      {DADOS_SIMULACAO.origem.cidade}, {DADOS_SIMULACAO.origem.uf}
                    </small>
                    <small className="block text-[#66766e] text-[11px] mt-0.5">
                      {DADOS_SIMULACAO.origem.dataLiberacao} · {DADOS_SIMULACAO.origem.horaLiberacao}
                    </small>
                  </span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2.5 bg-[#f0f7f2] rounded-[10px] p-3 mx-3.5 mb-3.5 text-xs">
              <Calendar className="w-5 h-5 text-[#137b55] shrink-0" />
              <div>
                <span className="text-[#66766e] block">Previsão de entrega</span>
                <strong className="block text-sm text-[#18332b]">
                  {DADOS_SIMULACAO.destino.previsaoEntrega}
                </strong>
              </div>
            </div>
          </section>
        </div>

        <p className="text-xs text-[#66766e] mt-3.5 text-center">
          O mapa indica as etapas registradas da encomenda, não a posição GPS exata do veículo em tempo real.
        </p>
      </main>

      <footer className="px-7 pb-5 text-center text-[11px] text-[#829187]">
        CK Soluções · Acompanhamento de pedidos
      </footer>
    </div>
  );
};

export default Rastreamento;
