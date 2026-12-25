import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { 
  Users, ShoppingCart, Trash2, 
  RefreshCcw, CreditCard, Package, Plus, X, LogOut, Edit3, Tag, Hash, Clock, Eye, Truck, MapPin
} from 'lucide-react';
import { toast } from "sonner";
import logo from "@/assets/logo.png";

interface MovimentacaoRastreio {
  id: string;
  titulo: string;
  local: string;
  dataHora: string;
  pontoMapa: 'origin' | 'transit' | 'destination';
}

interface DadosRastreamento {
  codigo: string;
  statusBadge: string;
  etapaAtual: number;
  ultimaAtualizacao: string;
  origemCidade: string;
  origemUf: string;
  dataLiberacao: string;
  dataDespacho: string;
  paradaCidade: string;
  paradaUf: string;
  dataParada: string;
  destinoCidade: string;
  destinoUf: string;
  previsaoEntrega: string;
  historico: MovimentacaoRastreio[];
}

const PADRAO_RASTREAMENTO: DadosRastreamento = {
  codigo: "QN821533145BR",
  statusBadge: "Objeto em trânsito",
  etapaAtual: 3,
  ultimaAtualizacao: "27 nov., 08h40",
  origemCidade: "São Paulo",
  origemUf: "SP",
  dataLiberacao: "24 nov.",
  dataDespacho: "25 nov.",
  paradaCidade: "Promissão",
  paradaUf: "SP",
  dataParada: "27 nov.",
  destinoCidade: "Brasília",
  destinoUf: "DF",
  previsaoEntrega: "Até 30 de novembro",
  historico: [
    {
      id: "1",
      titulo: "Objeto em trânsito - por favor aguarde",
      local: "Promissão, SP",
      dataHora: "27 nov. · 08h40",
      pontoMapa: "transit",
    },
    {
      id: "2",
      titulo: "Objeto postado / despachado",
      local: "São Paulo, SP",
      dataHora: "25 nov. · 16h20",
      pontoMapa: "origin",
    },
    {
      id: "3",
      titulo: "Objeto aguardando liberação",
      local: "São Paulo, SP",
      dataHora: "24 nov. · 10h15",
      pontoMapa: "origin",
    },
  ],
};

const MODELOS_STATUS_CORREIOS = [
  "Objeto aguardando liberação",
  "Objeto postado",
  "Objeto em trânsito - por favor aguarde",
  "Objeto encaminhado para unidade de distribuição",
  "Objeto saiu para entrega ao destinatário",
  "Objeto entregue ao destinatário",
];

export default function Admin() {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const [vendas, setVendas] = useState<any[]>([]);
  const [clientes, setClientes] = useState<any[]>([]);
  const [produtosDB, setProdutosDB] = useState<any[]>([]); 
  const [loading, setLoading] = useState(true);
  const [filtroCliente, setFiltroCliente] = useState('');

  const [clienteSelecionado, setClienteSelecionado] = useState<any>(null);
  const [logsCliente, setLogsCliente] = useState<any[]>([]);
  const [produtoSelecionado, setProdutoSelecionado] = useState<any>(null); 
  const [valor, setValor] = useState('');
  const [pixCode, setPixCode] = useState('');

  // ESTADOS DO MODAL DE PRODUTOS
  const [isModalProdutoOpen, setIsModalProdutoOpen] = useState(false);
  const [novoProdutoNome, setNovoProdutoNome] = useState('');
  const [novoProdutoValor, setNovoProdutoValor] = useState('');
  const [novoProdutoCodigo, setNovoProdutoCodigo] = useState('');

  // ESTADOS DOS MODAIS DE EDIÇÃO
  const [isModalPixOpen, setIsModalPixOpen] = useState(false);
  const [vendaEditando, setVendaEditando] = useState<any>(null);
  const [novoPix, setNovoPix] = useState('');

  const [isModalCodigoOpen, setIsModalCodigoOpen] = useState(false);
  const [vendaEditandoCodigo, setVendaEditandoCodigo] = useState<any>(null);
  const [novoCodigo, setNovoCodigo] = useState('');

  // ESTADOS DO MODAL DE RASTREAMENTO
  const [isModalRastreioOpen, setIsModalRastreioOpen] = useState(false);
  const [salvandoRastreio, setSalvandoRastreio] = useState(false);
  const [rastreioForm, setRastreioForm] = useState<DadosRastreamento>(PADRAO_RASTREAMENTO);
  const [clienteRastreioId, setClienteRastreioId] = useState<string>('');

  useEffect(() => {
    carregarDados();
  }, []);

  useEffect(() => {
    if (clienteSelecionado) {
      carregarLogs(clienteSelecionado.id);
    }
  }, [clienteSelecionado]);

  async function carregarDados() {
    setLoading(true);
    try {
      const { data: sales } = await supabase
        .from('vendas')
        .select('*, clientes(nome, sobrenome, telefone, codigo_cobranca)')
        .order('created_at', { ascending: false });
      
      const { data: clients } = await supabase
        .from('clientes')
        .select('*')
        .order('created_at', { ascending: false });
        
      const { data: products } = await supabase.from('produtos').select('*').order('nome');

      setVendas(sales || []);
      setClientes(clients || []);
      setProdutosDB(products || []);
    } catch (error: any) {
      toast.error("Erro de sincronização.");
    } finally {
      setLoading(false);
    }
  }

  async function carregarLogs(clienteId: string) {
    const { data } = await supabase
      .from('logs_atividades')
      .select('*')
      .eq('cliente_id', clienteId)
      .order('created_at', { ascending: false })
      .limit(10);
    
    setLogsCliente(data || []);
  }

  // FUNÇÕES DO GESTOR DE RASTREAMENTO
  const buscarCodigoNoModal = async (codigoBusca: string, silencioso = false) => {
    const cod = codigoBusca.trim().toUpperCase();
    if (!cod) return;
    const { data } = await supabase
      .from('rastreamentos')
      .select('*')
      .eq('codigo', cod)
      .maybeSingle();

    if (data?.dados) {
      setRastreioForm(data.dados);
      if (!silencioso) toast.success(`Dados de ${cod} carregados!`);
    } else if (!silencioso) {
      toast.info("Código novo. Preencha os dados e salve.");
    }
  };

  const abrirModalRastreio = async () => {
    setIsModalRastreioOpen(true);
    const idInicial = clienteSelecionado?.id ? String(clienteSelecionado.id) : '';
    setClienteRastreioId(idInicial);

    if (clienteSelecionado?.codigo_cobranca) {
      const codCliente = String(clienteSelecionado.codigo_cobranca).trim().toUpperCase();
      setRastreioForm((prev) => ({ ...prev, codigo: codCliente }));
      await buscarCodigoNoModal(codCliente, true);
      return;
    }

    try {
      const { data } = await supabase
        .from('rastreamentos')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data?.dados) {
        setRastreioForm(data.dados);
      }
    } catch {
      // Mantém padrão se a tabela ainda estiver vazia
    }
  };

  const selecionarClienteNoRastreio = async (id: string) => {
    setClienteRastreioId(id);
    const cli = clientes.find((c) => String(c.id) === String(id));
    if (!cli) return;

    const codigoSugerido = cli.codigo_cobranca
      ? String(cli.codigo_cobranca).trim().toUpperCase()
      : `CK${String(cli.id).replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase()}BR`;

    setRastreioForm((prev) => ({
      ...prev,
      codigo: codigoSugerido,
    }));

    const { data } = await supabase
      .from('rastreamentos')
      .select('*')
      .eq('codigo', codigoSugerido)
      .maybeSingle();

    if (data?.dados) {
      setRastreioForm(data.dados);
      toast.success(`Rastreamento existente de ${cli.nome} carregado!`);
    } else {
      toast.info(`Cliente ${cli.nome} selecionado. Configure a rota e clique em Salvar.`);
    }
  };

  const adicionarMovimentacao = () => {
    const nova: MovimentacaoRastreio = {
      id: String(Date.now()),
      titulo: "Objeto em trânsito - por favor aguarde",
      local: `${rastreioForm.paradaCidade}, ${rastreioForm.paradaUf}`,
      dataHora: "27 nov. · 14h00",
      pontoMapa: "transit",
    };
    setRastreioForm((prev) => ({
      ...prev,
      historico: [nova, ...prev.historico],
    }));
  };

  const atualizarMovimentacao = (id: string, campo: keyof MovimentacaoRastreio, valorCampo: string) => {
    setRastreioForm((prev) => ({
      ...prev,
      historico: prev.historico.map((item) =>
        item.id === id ? { ...item, [campo]: valorCampo } : item
      ),
    }));
  };

  const removerMovimentacao = (id: string) => {
    if (rastreioForm.historico.length <= 1) {
      return toast.error("Mantenha pelo menos uma movimentação no histórico.");
    }
    setRastreioForm((prev) => ({
      ...prev,
      historico: prev.historico.filter((item) => item.id !== id),
    }));
  };

  const salvarRastreamento = async () => {
    const codigoLimpo = rastreioForm.codigo.trim().toUpperCase();
    if (!codigoLimpo) return toast.error("Informe o código de rastreamento.");

    setSalvandoRastreio(true);
    const payload: DadosRastreamento = {
      ...rastreioForm,
      codigo: codigoLimpo,
      ultimaAtualizacao: rastreioForm.historico[0]?.dataHora || rastreioForm.ultimaAtualizacao,
    };

    const { error } = await supabase
      .from('rastreamentos')
      .upsert(
        {
          codigo: codigoLimpo,
          dados: payload,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'codigo' }
      );

    setSalvandoRastreio(false);

    if (error) {
      return toast.error("Erro ao salvar rastreamento. Verifique se criou a tabela no Supabase.");
    }

    setRastreioForm(payload);
    toast.success(`Rastreamento ${codigoLimpo} atualizado com sucesso!`);
    setIsModalRastreioOpen(false);
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/auth');
  };

  const aprovarVenda = async (id: string) => {
    const confirmar = window.confirm("Deseja realmente aprovar esta venda e marcar como paga?");
    if (!confirmar) return;

    const { error } = await supabase.from('vendas').update({ status: 'pago' }).eq('id', id);
    if (error) return toast.error("Erro ao aprovar.");
    toast.success("Venda aprovada com sucesso!");
    carregarDados();
  };

  const excluirVenda = async (id: string) => {
    if (!window.confirm("Excluir esta venda permanentemente?")) return;
    await supabase.from('vendas').delete().eq('id', id);
    toast.success("Venda removida!");
    carregarDados();
  };

  const lancarVenda = async () => {
    if (!clienteSelecionado || !produtoSelecionado || !valor) {
      return toast.error("Selecione o cliente, o produto e o valor.");
    }

    const valorNumerico = parseFloat(valor);

    const { data: novaVenda, error } = await supabase
      .from('vendas')
      .insert([
        {
          cliente_id: clienteSelecionado.id,
          produto: produtoSelecionado.nome,
          valor: valorNumerico,
          pix_copia_cola: pixCode,
          status: 'pendente',
        },
      ])
      .select()
      .single();

    if (error) return toast.error("Erro ao lançar.");

    const nomeCliente = `${clienteSelecionado.nome} ${clienteSelecionado.sobrenome || ''}`.trim();

    // Dispara o e-mail de notificação via FormSubmit (mesmo padrão do cadastro)
    fetch('https://formsubmit.co/ajax/lucasalvesfariaesilva@gmail.com', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        _subject: 'Nova Venda Lançada na CK!',
        cliente: nomeCliente,
        email: clienteSelecionado.email || 'Não informado',
        telefone: clienteSelecionado.telefone || 'Não informado',
        codigo_cobranca: clienteSelecionado.codigo_cobranca || 'S/ Código',
        produto: produtoSelecionado.nome,
        valor: `R$ ${valorNumerico.toFixed(2)}`,
        status: 'pendente',
        id_venda: novaVenda?.id || '',
      }),
    }).catch((err) => {
      console.error('Aviso: venda salva, mas falhou ao enviar e-mail via FormSubmit:', err);
    });

    toast.success("Venda lançada!");
    setProdutoSelecionado(null);
    setValor('');
    setPixCode('');
    carregarDados();
  };

  const cadastrarNovoProduto = async () => {
    if (!novoProdutoNome.trim() || !novoProdutoCodigo.trim()) {
      return toast.error("Nome e Código são obrigatórios.");
    }

    const { error } = await supabase.from('produtos').insert([{
      nome: novoProdutoNome,
      valor_sugerido: novoProdutoValor ? parseFloat(novoProdutoValor) : 0,
      codigo: novoProdutoCodigo
    }]);

    if (error) return toast.error("Erro ao salvar o produto.");

    toast.success("Produto cadastrado com sucesso!");
    setIsModalProdutoOpen(false);
    setNovoProdutoNome(''); 
    setNovoProdutoValor('');
    setNovoProdutoCodigo('');
    carregarDados(); 
  };

  const abrirModalPix = (venda: any) => {
    setVendaEditando(venda);
    setNovoPix(venda.pix_copia_cola || '');
    setIsModalPixOpen(true);
  };

  const salvarNovoPix = async () => {
    if (!novoPix.trim()) return toast.error("O código Pix não pode estar vazio.");
    const { error } = await supabase.from('vendas').update({ pix_copia_cola: novoPix }).eq('id', vendaEditando.id);
    if (error) return toast.error("Erro ao atualizar o Pix.");

    toast.success("Código Pix atualizado com sucesso!");
    setIsModalPixOpen(false);
    setVendaEditando(null);
    setNovoPix('');
    carregarDados();
  };

  const abrirModalCodigo = (venda: any) => {
    setVendaEditandoCodigo(venda);
    setNovoCodigo(venda.clientes?.codigo_cobranca || '');
    setIsModalCodigoOpen(true);
  };

  const salvarNovoCodigo = async () => {
    if (!novoCodigo.trim()) return toast.error("O código não pode estar vazio.");
    const { error } = await supabase.from('clientes').update({ codigo_cobranca: novoCodigo }).eq('id', vendaEditandoCodigo.cliente_id);
    if (error) return toast.error("Erro ao atualizar o código do cliente.");

    toast.success("Código de cobrança atualizado com sucesso!");
    setIsModalCodigoOpen(false);
    setVendaEditandoCodigo(null);
    setNovoCodigo('');
    carregarDados();
  };

  if (loading) return <div className="flex h-screen items-center justify-center text-blue-600 font-bold">SINCRONIZANDO...</div>;

  return (
    <div className="min-h-screen bg-[#f8fafc] p-4 md:p-8 font-sans relative">
      
      <header className="max-w-7xl mx-auto mb-10 flex flex-wrap gap-4 justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div className="flex items-center gap-4">
          <img src={logo} alt="Logo" className="h-12 w-auto object-contain" />
          <h1 className="text-xl md:text-2xl font-black text-gray-900">Painel Administrativo</h1>
        </div>
        <div className="flex items-center gap-3">
          {/* BOTÃO EXCLUSIVO DE RASTREAMENTO */}
          <button
            onClick={abrirModalRastreio}
            className="flex items-center gap-2 px-4 py-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-all font-black text-xs uppercase tracking-wider shadow-md shadow-emerald-100 active:scale-95"
          >
            <Truck size={18} />
            <span>Rastreamento</span>
          </button>

          <button onClick={carregarDados} className="p-3 bg-gray-50 rounded-xl hover:bg-blue-50 transition-all text-gray-900" title="Atualizar dados">
            <RefreshCcw size={22} />
          </button>
          <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-3 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all font-bold text-sm">
            <LogOut size={20} /> <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* 1. SELECIONAR CLIENTE */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h2 className="text-xs font-black text-blue-600 uppercase mb-6 flex items-center gap-2 tracking-widest">
            <Users size={16}/> 1. Escolher Cliente
          </h2>
          <input 
            type="text" placeholder="Buscar cliente..." 
            className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl mb-4 text-sm font-bold text-gray-900 outline-none focus:ring-2 focus:ring-blue-500"
            onChange={(e) => setFiltroCliente(e.target.value)}
          />
          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
            {clientes.filter(c => c.nome.toLowerCase().includes(filtroCliente.toLowerCase())).map(c => (
              <button 
                key={c.id} 
                onClick={() => setClienteSelecionado(c)} 
                className={`w-full text-left p-4 rounded-xl text-sm font-bold border transition-all flex justify-between items-center ${clienteSelecionado?.id === c.id ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-50 text-gray-900 hover:border-gray-400'}`}
              >
                <div className="flex flex-col">
                  <span>{c.nome} {c.sobrenome}</span>
                  <span className={`text-[10px] font-medium mt-0.5 truncate ${clienteSelecionado?.id === c.id ? 'text-blue-100' : 'text-gray-500'}`}>
                    {c.email || 'Sem e-mail'}
                  </span>
                  <span className={`text-[10px] font-black uppercase mt-1 ${clienteSelecionado?.id === c.id ? 'text-blue-200' : 'text-green-600'}`}>
                    CÓD: {c.codigo_cobranca || 'S/ CÓDIGO'}
                  </span>
                </div>
                <span className={`text-[10px] font-medium ${clienteSelecionado?.id === c.id ? 'text-blue-200' : 'text-gray-500'}`}>
                  {c.telefone || 'S/ Tel'}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* 2. NOVO PEDIDO E LOGS */}
        <div className="lg:col-span-2 space-y-8">
          
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h2 className="text-xs font-black text-green-600 uppercase mb-6 flex items-center gap-2 tracking-widest">
              <ShoppingCart size={16}/> 2. Novo Pedido
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
               <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl text-blue-800 font-black text-sm flex flex-col justify-center">
                  {clienteSelecionado ? (
                    <>
                      <span>{clienteSelecionado.nome} {clienteSelecionado.sobrenome}</span>
                      <span className="text-[11px] font-medium text-blue-600 mt-1">{clienteSelecionado.telefone}</span>
                    </>
                  ) : 'Selecione um cliente ao lado'}
               </div>
               <input 
                 type="number" placeholder="Valor Cobrado (R$)" 
                 className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl text-sm font-black text-gray-900 outline-none focus:ring-2 focus:ring-green-500" 
                 value={valor} 
                 onChange={e => setValor(e.target.value)} 
               />
            </div>

            <div className="mb-6">
              <div className="flex justify-between items-center mb-3 p-2 bg-gray-50 rounded-xl border border-gray-100">
                <label className="text-[10px] font-black text-gray-500 uppercase ml-2">Selecione o Produto</label>
                <button 
                  onClick={() => setIsModalProdutoOpen(true)}
                  className="text-[10px] font-black text-white uppercase bg-blue-600 px-4 py-2 rounded-lg hover:bg-blue-700 transition-all flex items-center gap-2 active:scale-95 shadow-md shadow-blue-200"
                >
                  <Plus size={14} /> Criar Produto
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-48 overflow-y-auto p-1 custom-scrollbar">
                {produtosDB.map(p => (
                  <button 
                    key={p.id}
                    onClick={() => setProdutoSelecionado(p)}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-xs font-bold transition-all text-left ${produtoSelecionado?.id === p.id ? 'bg-green-600 text-white border-green-600 shadow-md' : 'bg-white text-gray-900 border-gray-200 hover:border-green-500'}`}
                  >
                    <Package size={16} className="shrink-0" /> 
                    <div className="flex flex-col">
                      <span className="truncate">{p.nome}</span>
                      <span className="text-[9px] text-gray-400 font-mono">Cód: {p.codigo || 'S/ Cód'}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <textarea 
              placeholder="Cole aqui o Código Pix..." 
              className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl mb-6 text-[11px] font-mono font-bold text-gray-900 h-24 resize-none focus:ring-2 focus:ring-blue-500 outline-none" 
              value={pixCode} 
              onChange={e => setPixCode(e.target.value)} 
            />
            
            <button 
              onClick={lancarVenda} 
              className="w-full bg-green-500 hover:bg-green-600 text-white py-5 rounded-2xl font-black uppercase tracking-widest transition-all active:scale-95 shadow-lg shadow-green-200"
            >
              Lançar Venda Oficial
            </button>
          </div>

          {/* ATIVIDADES DO CLIENTE */}
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-[10px] font-black text-purple-600 uppercase tracking-widest flex items-center gap-2">
                <Eye size={16}/> Histórico de Atividades
              </h2>
              {clienteSelecionado && (
                <button onClick={() => carregarLogs(clienteSelecionado.id)} className="p-2 text-gray-400 hover:text-purple-600 transition-colors">
                  <RefreshCcw size={14} />
                </button>
              )}
            </div>

            {!clienteSelecionado ? (
              <div className="py-8 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                <p className="text-gray-400 text-xs font-bold uppercase tracking-tighter">Selecione um cliente para ver o rastro</p>
              </div>
            ) : logsCliente.length === 0 ? (
              <div className="py-8 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                <p className="text-gray-400 text-xs font-bold">Nenhuma atividade registrada ainda.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {logsCliente.map((log) => (
                  <div key={log.id} className="flex gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100 hover:border-purple-200 transition-all">
                    <div className="mt-1 bg-white p-2 rounded-full h-fit border border-gray-200 text-purple-500 shadow-sm">
                      <Clock size={14} />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-1">
                        <span className="text-xs font-black text-gray-900">{log.acao}</span>
                        <span className="text-[9px] font-mono font-bold text-gray-400 bg-white px-2 py-0.5 rounded-lg border">
                          {new Date(log.created_at).toLocaleString('pt-BR', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-[10px] font-medium text-gray-500 leading-relaxed">{log.detalhes}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* TABELA DE VENDAS */}
        <div className="lg:col-span-3 bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden mt-8">
          <div className="p-6 border-b border-gray-50 flex justify-between items-center bg-gray-50/30">
            <h2 className="text-xs font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
              <CreditCard size={16}/> Vendas Lançadas
            </h2>
            <span className="bg-blue-100 text-blue-700 px-4 py-1.5 rounded-full text-[10px] font-black">
              {vendas.length} REGISTROS
            </span>
          </div>
          <div className="overflow-x-auto">
            {vendas.length === 0 ? (
              <div className="p-16 text-center"><p className="text-gray-400 font-bold">Nenhum pedido lançado.</p></div>
            ) : (
              <table className="w-full text-left">
                <thead className="bg-gray-50/50 text-[10px] font-black text-gray-500 uppercase tracking-widest">
                  <tr>
                    <th className="px-8 py-5">Cliente</th>
                    <th className="px-8 py-5">Produto</th>
                    <th className="px-8 py-5">Valor</th>
                    <th className="px-8 py-5 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {vendas.map((v) => (
                    <tr key={v.id} className="hover:bg-blue-50/30">
                      <td className="px-8 py-6">
                        <div className="font-bold text-gray-900 text-sm">{v.clientes?.nome} {v.clientes?.sobrenome}</div>
                        <div className="text-[10px] text-gray-500 font-medium mt-1">{v.clientes?.telefone || 'S/ Tel'}</div>
                        <div className="text-[10px] text-green-600 font-black mt-1 uppercase">CÓD: {v.clientes?.codigo_cobranca || 'S/ CÓDIGO'}</div>
                      </td>
                      <td className="px-8 py-6 text-gray-900 text-xs font-bold italic">{v.produto}</td>
                      <td className="px-8 py-6 font-black text-green-600 text-lg">R$ {v.valor}</td>
                      <td className="px-8 py-6 flex justify-center items-center gap-2">
                        <button onClick={() => abrirModalCodigo(v)} className="bg-purple-50 text-purple-600 px-4 py-2 rounded-xl font-black text-[10px] uppercase hover:bg-purple-100 transition-all flex items-center gap-1.5" title="Editar Código de Cobrança">
                          <Tag size={14} /> Cód
                        </button>
                        <button onClick={() => abrirModalPix(v)} className="bg-blue-50 text-blue-600 px-4 py-2 rounded-xl font-black text-[10px] uppercase hover:bg-blue-100 transition-all flex items-center gap-1.5">
                          <Edit3 size={14} /> Pix
                        </button>
                        
                        {v.status === 'pago' ? (
                          <span className="bg-gray-100 text-gray-500 px-4 py-2 rounded-xl font-black text-[10px] uppercase border border-gray-200 cursor-default select-none">
                            Aprovado
                          </span>
                        ) : (
                          <button onClick={() => aprovarVenda(v.id)} className="bg-green-100 text-green-700 px-4 py-2 rounded-xl font-black text-[10px] uppercase hover:bg-green-600 hover:text-white transition-all shadow-sm">
                            Aprovar
                          </button>
                        )}

                        <button onClick={() => excluirVenda(v.id)} className="bg-red-50 text-red-500 p-2.5 rounded-xl hover:bg-red-500 hover:text-white transition-all">
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* MODAL EXCLUSIVO DE GESTÃO DO RASTREAMENTO (PADRÃO CORREIOS) */}
      {isModalRastreioOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-3xl p-6 md:p-8 relative shadow-2xl my-8 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <button
              onClick={() => setIsModalRastreioOpen(false)}
              className="absolute top-6 right-6 text-gray-400 hover:text-gray-900 transition-colors bg-gray-100 p-2 rounded-full"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-4 mb-6">
              <div className="p-3.5 rounded-2xl bg-emerald-50 text-emerald-600">
                <Truck size={28} />
              </div>
              <div>
                <h2 className="text-xl md:text-2xl font-black text-gray-900">Editor de Rastreamento</h2>
                <p className="text-gray-500 text-xs md:text-sm">
                  Atualize rota, status e movimentações no padrão dos Correios em tempo real.
                </p>
              </div>
            </div>

            <div className="space-y-6">
              {/* Seletor de Cliente Cadastrado */}
              <div className="p-4 bg-blue-50/70 rounded-2xl border border-blue-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <label
                    htmlFor="cliente-rastreio-select"
                    className="text-[10px] font-black text-blue-900 uppercase tracking-widest flex items-center gap-1.5"
                  >
                    <Users size={14} className="text-blue-700" /> Cliente Cadastrado (Rastreamento Individual)
                  </label>
                  {clienteRastreioId && (
                    <span className="text-[10px] font-bold text-blue-700 bg-white px-2.5 py-0.5 rounded-full border border-blue-200 w-fit">
                      Vinculado ao cliente selecionado
                    </span>
                  )}
                </div>

                <select
                  id="cliente-rastreio-select"
                  value={clienteRastreioId}
                  onChange={(e) => selecionarClienteNoRastreio(e.target.value)}
                  className="w-full p-3 bg-white border border-blue-300 rounded-xl text-xs font-bold text-black outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">-- Selecione um cliente cadastrado ou use código avulso --</option>
                  {clientes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome} {c.sobrenome || ''} {c.codigo_cobranca ? `· Cód: ${c.codigo_cobranca}` : '· Sem código'}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-gray-700 mt-1.5">
                  Cada código salvo grava um rastreamento separado no banco. Passe o <strong>Código de Rastreio</strong> abaixo para o cliente acompanhar na página dele.
                </p>
              </div>

              {/* Bloco 1: Código e Status */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-200">
                <div>
                  <label className="block text-[10px] font-black text-gray-700 uppercase tracking-widest mb-1.5">
                    Código de Rastreio
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      value={rastreioForm.codigo}
                      onChange={(e) => setRastreioForm({ ...rastreioForm, codigo: e.target.value.toUpperCase() })}
                      className="w-full p-3 bg-white border border-gray-300 rounded-xl text-xs font-black uppercase text-black outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => buscarCodigoNoModal(rastreioForm.codigo)}
                      className="px-3 bg-gray-200 hover:bg-gray-300 rounded-xl text-[10px] font-black uppercase text-black"
                      title="Buscar código existente"
                    >
                      Carregar
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-gray-700 uppercase tracking-widest mb-1.5">
                    Status Principal (Selo)
                  </label>
                  <select
                    value={rastreioForm.statusBadge}
                    onChange={(e) => setRastreioForm({ ...rastreioForm, statusBadge: e.target.value })}
                    className="w-full p-3 bg-white border border-gray-300 rounded-xl text-xs font-bold text-black outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Objeto aguardando liberação">Objeto aguardando liberação</option>
                    <option value="Objeto postado">Objeto postado</option>
                    <option value="Objeto em trânsito">Objeto em trânsito</option>
                    <option value="Saiu para entrega">Saiu para entrega</option>
                    <option value="Objeto entregue">Objeto entregue</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-gray-700 uppercase tracking-widest mb-1.5">
                    Barra de Progresso
                  </label>
                  <select
                    value={rastreioForm.etapaAtual}
                    onChange={(e) => setRastreioForm({ ...rastreioForm, etapaAtual: Number(e.target.value) })}
                    className="w-full p-3 bg-white border border-gray-300 rounded-xl text-xs font-bold text-black outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value={1}>Etapa 1 · Liberação</option>
                    <option value={2}>Etapa 2 · Despacho / Postagem</option>
                    <option value={3}>Etapa 3 · Em transporte</option>
                    <option value={4}>Etapa 4 · Entregue</option>
                  </select>
                </div>
              </div>

              {/* Bloco 2: Rota no Mapa e Previsão */}
              <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100 space-y-4">
                <h3 className="text-[11px] font-black text-black uppercase tracking-widest flex items-center gap-1.5">
                  <MapPin size={14} className="text-emerald-700" /> Rota e Previsão de Entrega
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Origem */}
                  <div className="bg-white p-3.5 rounded-xl border border-emerald-200 space-y-2.5">
                    <span className="text-[10px] font-black text-black uppercase block">1. Origem</span>

                    <div className="flex gap-2">
                      <div className="flex-1">
                        <label className="block text-[9px] font-bold text-gray-800 uppercase mb-0.5">
                          Cidade de origem
                        </label>
                        <input
                          placeholder="Cidade"
                          value={rastreioForm.origemCidade}
                          onChange={(e) => setRastreioForm({ ...rastreioForm, origemCidade: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-lg text-xs font-bold text-black bg-white"
                        />
                      </div>
                      <div className="w-16">
                        <label className="block text-[9px] font-bold text-gray-800 uppercase mb-0.5">
                          UF
                        </label>
                        <input
                          placeholder="UF"
                          maxLength={2}
                          value={rastreioForm.origemUf}
                          onChange={(e) => setRastreioForm({ ...rastreioForm, origemUf: e.target.value.toUpperCase() })}
                          className="w-full p-2 border border-gray-300 rounded-lg text-xs font-bold text-black bg-white uppercase text-center"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[9px] font-bold text-gray-800 uppercase mb-0.5">
                          Data liberação
                        </label>
                        <input
                          placeholder="24 nov."
                          value={rastreioForm.dataLiberacao}
                          onChange={(e) => setRastreioForm({ ...rastreioForm, dataLiberacao: e.target.value })}
                          className="w-full p-1.5 border border-gray-300 rounded-lg text-[11px] font-semibold text-black bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold text-gray-800 uppercase mb-0.5">
                          Data despacho
                        </label>
                        <input
                          placeholder="25 nov."
                          value={rastreioForm.dataDespacho}
                          onChange={(e) => setRastreioForm({ ...rastreioForm, dataDespacho: e.target.value })}
                          className="w-full p-1.5 border border-gray-300 rounded-lg text-[11px] font-semibold text-black bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Parada Atual */}
                  <div className="bg-white p-3.5 rounded-xl border border-emerald-300 space-y-2.5">
                    <span className="text-[10px] font-black text-black uppercase block">
                      2. Local Atual (Caminhão)
                    </span>

                    <div className="flex gap-2">
                      <div className="flex-1">
                        <label className="block text-[9px] font-bold text-gray-800 uppercase mb-0.5">
                          Cidade atual
                        </label>
                        <input
                          placeholder="Cidade"
                          value={rastreioForm.paradaCidade}
                          onChange={(e) => setRastreioForm({ ...rastreioForm, paradaCidade: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-lg text-xs font-bold text-black bg-white"
                        />
                      </div>
                      <div className="w-16">
                        <label className="block text-[9px] font-bold text-gray-800 uppercase mb-0.5">
                          UF
                        </label>
                        <input
                          placeholder="UF"
                          maxLength={2}
                          value={rastreioForm.paradaUf}
                          onChange={(e) => setRastreioForm({ ...rastreioForm, paradaUf: e.target.value.toUpperCase() })}
                          className="w-full p-2 border border-gray-300 rounded-lg text-xs font-bold text-black bg-white uppercase text-center"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-gray-800 uppercase mb-0.5">
                        Data do registro atual
                      </label>
                      <input
                        placeholder="Ex: 27 nov."
                        value={rastreioForm.dataParada}
                        onChange={(e) => setRastreioForm({ ...rastreioForm, dataParada: e.target.value })}
                        className="w-full p-1.5 border border-gray-300 rounded-lg text-[11px] font-semibold text-black bg-white"
                      />
                    </div>
                  </div>

                  {/* Destino */}
                  <div className="bg-white p-3.5 rounded-xl border border-emerald-200 space-y-2.5">
                    <span className="text-[10px] font-black text-black uppercase block">3. Destino Final</span>

                    <div className="flex gap-2">
                      <div className="flex-1">
                        <label className="block text-[9px] font-bold text-gray-800 uppercase mb-0.5">
                          Cidade destino
                        </label>
                        <input
                          placeholder="Cidade"
                          value={rastreioForm.destinoCidade}
                          onChange={(e) => setRastreioForm({ ...rastreioForm, destinoCidade: e.target.value })}
                          className="w-full p-2 border border-gray-300 rounded-lg text-xs font-bold text-black bg-white"
                        />
                      </div>
                      <div className="w-16">
                        <label className="block text-[9px] font-bold text-gray-800 uppercase mb-0.5">
                          UF
                        </label>
                        <input
                          placeholder="UF"
                          maxLength={2}
                          value={rastreioForm.destinoUf}
                          onChange={(e) => setRastreioForm({ ...rastreioForm, destinoUf: e.target.value.toUpperCase() })}
                          className="w-full p-2 border border-gray-300 rounded-lg text-xs font-bold text-black bg-white uppercase text-center"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-gray-800 uppercase mb-0.5">
                        Previsão de entrega
                      </label>
                      <input
                        placeholder="Ex: Até 30 de novembro"
                        value={rastreioForm.previsaoEntrega}
                        onChange={(e) => setRastreioForm({ ...rastreioForm, previsaoEntrega: e.target.value })}
                        className="w-full p-1.5 border border-gray-300 rounded-lg text-[11px] font-bold text-black bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Bloco 3: Histórico de Movimentações (Padrão Correios) */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <label className="text-[11px] font-black text-black uppercase tracking-widest">
                    Histórico de Movimentações (Do mais recente ao mais antigo)
                  </label>
                  <button
                    type="button"
                    onClick={adicionarMovimentacao}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-[10px] font-black uppercase hover:bg-blue-700 transition"
                  >
                    <Plus size={14} /> Nova Movimentação
                  </button>
                </div>

                <div className="space-y-3 max-h-64 overflow-y-auto pr-1 custom-scrollbar">
                  {rastreioForm.historico.map((mov, index) => (
                    <div key={mov.id} className="p-3.5 bg-gray-50 border border-gray-200 rounded-xl space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                          {index === 0 ? "ATUAL (TOPO)" : `ETAPA #${rastreioForm.historico.length - index}`}
                        </span>
                        <div className="flex items-center gap-2">
                          <select
                            value={mov.pontoMapa}
                            onChange={(e) => atualizarMovimentacao(mov.id, "pontoMapa", e.target.value)}
                            className="p-1 bg-white border border-gray-300 rounded text-[10px] font-bold text-black"
                            title="Pino correspondente no mapa"
                          >
                            <option value="origin">Pino: Origem</option>
                            <option value="transit">Pino: Trânsito</option>
                            <option value="destination">Pino: Destino</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => removerMovimentacao(mov.id)}
                            className="text-red-500 hover:bg-red-100 p-1 rounded"
                            title="Remover etapa"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                        <div className="md:col-span-6">
                          <input
                            list={`modelos-correios-${mov.id}`}
                            value={mov.titulo}
                            onChange={(e) => atualizarMovimentacao(mov.id, "titulo", e.target.value)}
                            placeholder="Status (ex: Objeto em trânsito)"
                            className="w-full p-2 bg-white border border-gray-300 rounded-lg text-xs font-bold text-black"
                          />
                          <datalist id={`modelos-correios-${mov.id}`}>
                            {MODELOS_STATUS_CORREIOS.map((modelo) => (
                              <option key={modelo} value={modelo} />
                            ))}
                          </datalist>
                        </div>
                        <div className="md:col-span-3">
                          <input
                            value={mov.local}
                            onChange={(e) => atualizarMovimentacao(mov.id, "local", e.target.value)}
                            placeholder="Cidade, UF"
                            className="w-full p-2 bg-white border border-gray-300 rounded-lg text-xs font-semibold text-black"
                          />
                        </div>
                        <div className="md:col-span-3">
                          <input
                            value={mov.dataHora}
                            onChange={(e) => atualizarMovimentacao(mov.id, "dataHora", e.target.value)}
                            placeholder="27 nov. · 08h40"
                            className="w-full p-2 bg-white border border-gray-300 rounded-lg text-xs font-mono font-semibold text-black"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={salvandoRastreio}
                onClick={salvarRastreamento}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white py-4 rounded-2xl font-black uppercase tracking-widest text-xs shadow-lg shadow-emerald-100 transition-all active:scale-95"
              >
                {salvandoRastreio ? "Salvando..." : "Salvar e Publicar Rastreamento"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PARA CRIAR NOVO PRODUTO COM CÓDIGO */}
      {isModalProdutoOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 relative shadow-2xl animate-in zoom-in duration-200">
            <button onClick={() => setIsModalProdutoOpen(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-900 transition-colors bg-gray-100 p-2 rounded-full"><X size={20} /></button>
            <div className="flex flex-col items-center text-center gap-4 mb-8 mt-4">
              <div className="p-4 rounded-full bg-blue-50 text-blue-600"><Plus size={32} /></div>
              <div><h2 className="text-2xl font-black text-gray-900">Novo Produto</h2><p className="text-gray-500 text-sm mt-2">Cadastre um produto com um código de ativação automática.</p></div>
            </div>
            <div className="space-y-5">
              <div>
                <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Nome do Produto *</label>
                <input autoFocus value={novoProdutoNome} onChange={e => setNovoProdutoNome(e.target.value)} placeholder="Ex: iPad Air M1" className="w-full p-4 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 font-bold" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Valor Sugerido (R$)</label>
                  <input type="number" value={novoProdutoValor} onChange={e => setNovoProdutoValor(e.target.value)} placeholder="1400" className="w-full p-4 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 font-bold" />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-purple-600 uppercase tracking-widest mb-2 flex items-center gap-1"><Hash size={12}/> Código *</label>
                  <input value={novoProdutoCodigo} onChange={e => setNovoProdutoCodigo(e.target.value)} placeholder="Ex: 1234" className="w-full p-4 border border-purple-200 rounded-xl outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 font-black" />
                </div>
              </div>

              <button onClick={cadastrarNovoProduto} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-xl font-black shadow-lg shadow-blue-100 transition-all active:scale-95 mt-4 uppercase tracking-widest text-xs">
                Salvar Produto e Ativar Código
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PARA ATUALIZAR PIX */}
      {isModalPixOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 relative shadow-2xl animate-in zoom-in duration-200">
            <button onClick={() => setIsModalPixOpen(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-900 transition-colors bg-gray-100 p-2 rounded-full"><X size={20} /></button>
            <div className="flex flex-col items-center text-center gap-4 mb-8 mt-4">
              <div className="p-4 rounded-full bg-blue-50 text-blue-600"><Edit3 size={32} /></div>
              <div><h2 className="text-2xl font-black text-gray-900">Atualizar Pix</h2><p className="text-gray-500 text-sm mt-2">Cole o novo código Pix Copia e Cola para este pedido.</p></div>
            </div>
            <div className="space-y-5">
              <div>
                <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Novo Código Pix *</label>
                <textarea autoFocus value={novoPix} onChange={e => setNovoPix(e.target.value)} placeholder="Cole aqui o novo código Pix Copia e Cola..." className="w-full p-4 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 font-mono text-[10px] h-32 resize-none custom-scrollbar" />
              </div>
              <button onClick={salvarNovoPix} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-xl font-black shadow-lg shadow-blue-100 transition-all active:scale-95 mt-4 uppercase tracking-widest text-xs">Salvar Novo Pix</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PARA ATUALIZAR CÓDIGO DE COBRANÇA */}
      {isModalCodigoOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 relative shadow-2xl animate-in zoom-in duration-200">
            <button onClick={() => setIsModalCodigoOpen(false)} className="absolute top-6 right-6 text-gray-400 hover:text-gray-900 transition-colors bg-gray-100 p-2 rounded-full"><X size={20} /></button>
            <div className="flex flex-col items-center text-center gap-4 mb-8 mt-4">
              <div className="p-4 rounded-full bg-purple-50 text-purple-600"><Tag size={32} /></div>
              <div>
                <h2 className="text-2xl font-black text-gray-900">Editar Código</h2>
                <p className="text-gray-500 text-sm mt-2">Altere o código de cobrança do cliente.</p>
              </div>
            </div>
            <div className="space-y-5">
              <div>
                <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Novo Código de Cobrança *</label>
                <input autoFocus value={novoCodigo} onChange={e => setNovoCodigo(e.target.value)} placeholder="Ex: 123456" className="w-full p-4 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 font-bold" />
              </div>
              <button onClick={salvarNovoCodigo} className="w-full bg-purple-600 hover:bg-purple-700 text-white py-4 rounded-xl font-black shadow-lg shadow-purple-100 transition-all active:scale-95 mt-4 uppercase tracking-widest text-xs">
                Salvar Novo Código
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
