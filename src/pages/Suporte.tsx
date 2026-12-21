import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { dataHoraBR, erroMsg } from "../lib/format";

interface Chamado { id: string; numero: number; assunto: string; categoria: string; prioridade: string; descricao: string; status: string; resposta: string | null; respondido_em: string | null; criado_em: string }

const CATEGORIAS: Record<string, string> = { duvida: "Dúvida de uso", erro: "Erro ou falha", solicitacao: "Solicitação" };
const STATUS: Record<string, string> = { aberto: "Aberto", em_andamento: "Em andamento", resolvido: "Resolvido" };

export default function Suporte() {
  const { usuario, entidade } = useAuth();
  const admin = usuario?.perfil === "admin";
  const [lista, setLista] = useState<Chamado[]>([]);
  const [assunto, setAssunto] = useState(""); const [categoria, setCategoria] = useState("duvida");
  const [prioridade, setPrioridade] = useState("normal"); const [descricao, setDescricao] = useState("");
  const [msg, setMsg] = useState(""); const [enviando, setEnviando] = useState(false);

  const carregar = useCallback(async () => {
    const { data } = await supabase.from("chamado").select("*").order("criado_em", { ascending: false }).limit(100);
    setLista((data ?? []) as Chamado[]);
  }, []);
  useEffect(() => { carregar(); }, [carregar]);

  async function abrir(e: React.FormEvent) {
    e.preventDefault(); setMsg(""); setEnviando(true);
    const { error } = await supabase.from("chamado").insert({ entidade_id: entidade!.id, criado_por: usuario!.id, assunto, categoria, prioridade, descricao });
    setEnviando(false);
    if (error) { setMsg(erroMsg(error)); return; }
    setMsg("Chamado aberto. A equipe de suporte foi acionada e responderá por aqui."); setAssunto(""); setDescricao(""); setPrioridade("normal"); carregar();
  }
  async function atualizar(c: Chamado, campos: Partial<Chamado>) {
    const extra = "resposta" in campos ? { respondido_em: new Date().toISOString() } : {};
    const { error } = await supabase.from("chamado").update({ ...campos, ...extra }).eq("id", c.id);
    if (error) setMsg(erroMsg(error)); carregar();
  }

  return (
    <>
      <h1>Suporte</h1>
      <div className="card">
        <h2>Abrir chamado</h2>
        <p>Descreva o que aconteceu. Para casos urgentes, use também o WhatsApp do menu lateral.</p>
        <form onSubmit={abrir}>
          <div className="grade">
            <label className="larga">Assunto *<input required value={assunto} onChange={(e) => setAssunto(e.target.value)} /></label>
            <label>Tipo<select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              {Object.entries(CATEGORIAS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label>Prioridade<select value={prioridade} onChange={(e) => setPrioridade(e.target.value)}>
              <option value="normal">Normal</option><option value="urgente">Urgente</option></select></label>
            <label className="larga">Descrição *<textarea required rows={5} value={descricao} onChange={(e) => setDescricao(e.target.value)} /></label>
          </div>
          <div className="acoes"><button className="primario" disabled={enviando}>Enviar chamado</button></div>
        </form>
        {msg && <p className="aviso">{msg}</p>}
      </div>
      <div className="card">
        <h2>{admin ? "Chamados da entidade" : "Meus chamados"}</h2>
        {lista.length === 0 ? <p className="vazio">Nenhum chamado aberto.</p> : lista.map((c) => (
          <div key={c.id} style={{ borderTop: "1px solid #e2e5ea", padding: "10px 0" }}>
            <b>#{c.numero} · {c.assunto}</b> {c.prioridade === "urgente" && <span className="vermelho">URGENTE</span>}<br />
            <small>{CATEGORIAS[c.categoria]} · {dataHoraBR(c.criado_em)} · {STATUS[c.status]}</small>
            <p style={{ whiteSpace: "pre-wrap" }}>{c.descricao}</p>
            {c.resposta && <p style={{ whiteSpace: "pre-wrap", background: "#eef3ff", padding: 8, borderRadius: 6 }}><b>Resposta do suporte{c.respondido_em ? ` (${dataHoraBR(c.respondido_em)})` : ""}:</b><br />{c.resposta}</p>}
            {admin && <Responder c={c} onSalvar={atualizar} />}
          </div>
        ))}
      </div>
    </>
  );
}

function Responder({ c, onSalvar }: { c: Chamado; onSalvar: (c: Chamado, campos: Partial<Chamado>) => void }) {
  const [texto, setTexto] = useState(c.resposta ?? ""); const [status, setStatus] = useState(c.status);
  return (
    <div className="acoes" style={{ alignItems: "flex-start", gap: 8, flexWrap: "wrap" }}>
      <textarea rows={2} style={{ flex: 1, minWidth: 240 }} placeholder="Escreva a resposta" value={texto} onChange={(e) => setTexto(e.target.value)} />
      <select style={{ width: "auto" }} value={status} onChange={(e) => setStatus(e.target.value)}>
        {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <button className="primario" onClick={() => onSalvar(c, { resposta: texto, status })}>Salvar resposta</button>
    </div>
  );
}
