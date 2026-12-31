import React, { useEffect, useState } from 'react';
import api from './services/api';

export default function Estoque({ produtos }) {
  const [saldos, setSaldos] = useState([]);
  const [form, setForm] = useState({ produto_id: '', tipo: 'entrada', quantidade: '' });
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState(false);
  async function carregar() {
    try { const resposta = await api.get('/estoque/resumo'); setSaldos(resposta.data); }
    catch { setErro(true); setMensagem('Não foi possível consultar o estoque.'); }
  }
  useEffect(() => { carregar(); }, []);
  async function registrar(evento) {
    evento.preventDefault();
    try {
      await api.post('/movimentacoes', { produto_id: Number(form.produto_id), tipo: form.tipo, quantidade: Number(form.quantidade) });
      setErro(false); setMensagem('Movimentação registrada.');
      setForm({ produto_id: '', tipo: 'entrada', quantidade: '' });
      await carregar();
    } catch (e) { setErro(true); setMensagem(e.response?.data?.erro || 'Não foi possível registrar.'); }
  }
  return <section className="association-layout">
    <form className="panel form-panel" onSubmit={registrar}>
      <p className="eyebrow">MOVIMENTAÇÃO</p><h3>Registrar entrada ou saída</h3>
      <label>Produto<select required value={form.produto_id} onChange={e => setForm({ ...form, produto_id: e.target.value })}>
        <option value="">Selecione</option>{produtos.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
      </select></label>
      <label>Tipo<select value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value })}>
        <option value="entrada">Entrada</option><option value="saida">Saída</option>
      </select></label>
      <label>Quantidade<input required type="number" min="1" step="1" value={form.quantidade} onChange={e => setForm({ ...form, quantidade: e.target.value })}/></label>
      <button className="primary" type="submit">Registrar movimentação</button>
      {mensagem && <p className={`notice ${erro ? 'error' : 'success'}`}>{mensagem}</p>}
    </form>
    <section className="panel list-panel">
      <p className="eyebrow">SALDOS</p><h3>Resumo do estoque</h3>
      {!saldos.length ? <p>Cadastre um produto para acompanhar o saldo.</p> :
        <div className="table-wrap"><table><thead><tr><th>Produto</th><th>Entradas</th><th>Saídas</th><th>Saldo</th></tr></thead>
          <tbody>{saldos.map(p => <tr key={p.produto_id}><td>{p.nome}</td><td>{p.entradas}</td><td>{p.saidas}</td><td><strong>{p.saldo}</strong></td></tr>)}</tbody>
        </table></div>}
    </section>
  </section>;
}
