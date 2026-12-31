import React, { useEffect, useMemo, useState } from 'react';
import api from './services/api';
import Estoque from './Estoque';

const money = (value) => Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const emptyProduct = { nome: '', descricao: '', preco: '', codigo_barras: '' };
const emptySupplier = { nome: '', cnpj: '', endereco: '', contato: '' };

function App() {
  const [tab, setTab] = useState('produtos');
  const [produtos, setProdutos] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [associacoes, setAssociacoes] = useState([]);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [supplierForm, setSupplierForm] = useState(emptySupplier);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [produtoId, setProdutoId] = useState('');
  const [fornecedorId, setFornecedorId] = useState('');
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState({ type: '', text: '' });

  const notify = (type, text) => { setNotice({ type, text }); window.setTimeout(() => setNotice({ type: '', text: '' }), 3500); };
  const load = async () => {
    try {
      const [p, f, a] = await Promise.all([api.get('/produtos'), api.get('/fornecedores'), api.get('/associacoes')]);
      setProdutos(p.data); setFornecedores(f.data); setAssociacoes(a.data);
    } catch { notify('error', 'Não foi possível conectar à API. Verifique se o backend está ativo.'); }
  };
  useEffect(() => { load(); }, []);

  const filteredProducts = useMemo(() => produtos.filter(p =>
    `${p.nome} ${p.descricao} ${p.codigo_barras}`.toLowerCase().includes(search.toLowerCase())), [produtos, search]);
  const filteredSuppliers = useMemo(() => fornecedores.filter(f =>
    `${f.nome} ${f.cnpj} ${f.contato}`.toLowerCase().includes(search.toLowerCase())), [fornecedores, search]);

  const saveProduct = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...productForm, preco: Number(productForm.preco || 0) };
      if (editingProduct) await api.put(`/produtos/${editingProduct}`, payload);
      else await api.post('/produtos', payload);
      setProductForm(emptyProduct); setEditingProduct(null); notify('success', 'Produto salvo com sucesso.'); load();
    } catch (err) { notify('error', err.response?.data?.erro || 'Erro ao salvar produto.'); }
  };
  const saveSupplier = async (e) => {
    e.preventDefault();
    try {
      if (editingSupplier) await api.put(`/fornecedores/${editingSupplier}`, supplierForm);
      else await api.post('/fornecedores', supplierForm);
      setSupplierForm(emptySupplier); setEditingSupplier(null); notify('success', 'Fornecedor salvo com sucesso.'); load();
    } catch (err) { notify('error', err.response?.data?.erro || 'Erro ao salvar fornecedor.'); }
  };
  const remove = async (kind, id) => {
    if (!window.confirm('Confirma a exclusão deste registro?')) return;
    try { await api.delete(`/${kind}/${id}`); notify('success', 'Registro excluído.'); load(); }
    catch (err) { notify('error', err.response?.data?.erro || 'Não foi possível excluir.'); }
  };
  const editProduct = (p) => { setProductForm({ nome: p.nome, descricao: p.descricao, preco: p.preco, codigo_barras: p.codigo_barras }); setEditingProduct(p.id); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const editSupplier = (f) => { setSupplierForm({ nome: f.nome, cnpj: f.cnpj, endereco: f.endereco, contato: f.contato }); setEditingSupplier(f.id); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const associate = async (e) => {
    e.preventDefault();
    try { await api.post('/associacoes', { produto_id: Number(produtoId), fornecedor_id: Number(fornecedorId) }); setProdutoId(''); setFornecedorId(''); notify('success', 'Associação criada.'); load(); }
    catch (err) { notify('error', err.response?.data?.erro || 'Erro ao associar.'); }
  };
  const removeAssociation = async (a) => {
    try { await api.delete(`/associacoes/${a.produto_id}/${a.fornecedor_id}`); notify('success', 'Associação removida.'); load(); }
    catch { notify('error', 'Não foi possível remover a associação.'); }
  };

  return <div className="app-shell">
    <header className="topbar"><div className="brand-mark">GF</div><div><p className="eyebrow">PROJETO INTEGRADOR</p><h1>Gestão de produtos e fornecedores</h1></div><span className="status"><i/> Sistema de gestão</span></header>
    <main className="container">
      <section className="welcome"><div><p className="eyebrow">PAINEL DE CONTROLE</p><h2>Visão geral</h2><p>Cadastre produtos, organize fornecedores e gerencie os vínculos entre eles.</p></div><div className="date-chip">Full Stack · Node.js + React</div></section>
      <section className="stats">
        <article className="stat-card"><span>Produtos cadastrados</span><strong>{produtos.length}</strong><small>Itens no catálogo</small></article>
        <article className="stat-card"><span>Fornecedores</span><strong>{fornecedores.length}</strong><small>Parceiros cadastrados</small></article>
        <article className="stat-card"><span>Associações</span><strong>{associacoes.length}</strong><small>Vínculos ativos</small></article>
      </section>
      {notice.text && <div className={`notice ${notice.type}`}>{notice.text}</div>}
      <nav className="tabs">
        <button className={tab === 'produtos' ? 'active' : ''} onClick={() => { setTab('produtos'); setSearch(''); }}>Produtos</button>
        <button className={tab === 'fornecedores' ? 'active' : ''} onClick={() => { setTab('fornecedores'); setSearch(''); }}>Fornecedores</button>
        <button className={tab === 'associacoes' ? 'active' : ''} onClick={() => { setTab('associacoes'); setSearch(''); }}>Produto / Fornecedor</button>
        <button className={tab === 'estoque' ? 'active' : ''} onClick={() => { setTab('estoque'); setSearch(''); }}>Estoque</button>
      </nav>

      {tab === 'estoque' && <Estoque produtos={produtos}/>}
      {tab === 'produtos' && <section className="content-grid">
        <form className="panel form-panel" onSubmit={saveProduct}>
          <div className="panel-heading"><div><p className="eyebrow">CATÁLOGO</p><h3>{editingProduct ? 'Editar produto' : 'Novo produto'}</h3></div><span className="step-number">01</span></div>
          <label>Nome do produto *<input required value={productForm.nome} onChange={e => setProductForm({ ...productForm, nome: e.target.value })} placeholder="Ex.: Teclado USB"/></label>
          <label>Descrição<textarea rows="3" value={productForm.descricao} onChange={e => setProductForm({ ...productForm, descricao: e.target.value })} placeholder="Detalhes do produto"/></label>
          <div className="two-fields"><label>Preço (R$)<input type="number" min="0" step="0.01" value={productForm.preco} onChange={e => setProductForm({ ...productForm, preco: e.target.value })} placeholder="0,00"/></label><label>Código de barras<input value={productForm.codigo_barras} onChange={e => setProductForm({ ...productForm, codigo_barras: e.target.value })} placeholder="EAN / GTIN"/></label></div>
          <div className="form-actions"><button className="primary" type="submit">{editingProduct ? 'Salvar alterações' : 'Cadastrar produto'}</button>{editingProduct && <button type="button" className="secondary" onClick={() => { setEditingProduct(null); setProductForm(emptyProduct); }}>Cancelar</button>}</div>
        </form>
        <section className="panel list-panel"><div className="panel-heading"><div><p className="eyebrow">REGISTROS</p><h3>Produtos <span className="count">{produtos.length}</span></h3></div><input className="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar produto..."/></div>
          {filteredProducts.length === 0 ? <Empty text="Nenhum produto encontrado."/> : <div className="table-wrap"><table><thead><tr><th>Produto</th><th>Preço</th><th>Código de barras</th><th>Ações</th></tr></thead><tbody>{filteredProducts.map(p => <tr key={p.id}><td><strong>{p.nome}</strong><small>{p.descricao || 'Sem descrição'}</small></td><td>{money(p.preco)}</td><td>{p.codigo_barras || '—'}</td><td><div className="actions"><button className="icon-btn" title="Editar" onClick={() => editProduct(p)}>Editar</button><button className="icon-btn danger" title="Excluir" onClick={() => remove('produtos', p.id)}>Excluir</button></div></td></tr>)}</tbody></table></div>}
        </section>
      </section>}

      {tab === 'fornecedores' && <section className="content-grid">
        <form className="panel form-panel" onSubmit={saveSupplier}>
          <div className="panel-heading"><div><p className="eyebrow">PARCEIROS</p><h3>{editingSupplier ? 'Editar fornecedor' : 'Novo fornecedor'}</h3></div><span className="step-number">02</span></div>
          <label>Nome do fornecedor *<input required value={supplierForm.nome} onChange={e => setSupplierForm({ ...supplierForm, nome: e.target.value })} placeholder="Razão social / nome"/></label>
          <label>CNPJ<input value={supplierForm.cnpj} onChange={e => setSupplierForm({ ...supplierForm, cnpj: e.target.value })} placeholder="00.000.000/0000-00"/></label>
          <label>Endereço<input value={supplierForm.endereco} onChange={e => setSupplierForm({ ...supplierForm, endereco: e.target.value })} placeholder="Rua, número, cidade"/></label>
          <label>Contato<input value={supplierForm.contato} onChange={e => setSupplierForm({ ...supplierForm, contato: e.target.value })} placeholder="Telefone ou e-mail"/></label>
          <div className="form-actions"><button className="primary" type="submit">{editingSupplier ? 'Salvar alterações' : 'Cadastrar fornecedor'}</button>{editingSupplier && <button type="button" className="secondary" onClick={() => { setEditingSupplier(null); setSupplierForm(emptySupplier); }}>Cancelar</button>}</div>
        </form>
        <section className="panel list-panel"><div className="panel-heading"><div><p className="eyebrow">REGISTROS</p><h3>Fornecedores <span className="count">{fornecedores.length}</span></h3></div><input className="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar fornecedor..."/></div>
          {filteredSuppliers.length === 0 ? <Empty text="Nenhum fornecedor encontrado."/> : <div className="table-wrap"><table><thead><tr><th>Fornecedor</th><th>CNPJ</th><th>Contato</th><th>Ações</th></tr></thead><tbody>{filteredSuppliers.map(f => <tr key={f.id}><td><strong>{f.nome}</strong><small>{f.endereco || 'Endereço não informado'}</small></td><td>{f.cnpj || '—'}</td><td>{f.contato || '—'}</td><td><div className="actions"><button className="icon-btn" onClick={() => editSupplier(f)}>Editar</button><button className="icon-btn danger" onClick={() => remove('fornecedores', f.id)}>Excluir</button></div></td></tr>)}</tbody></table></div>}
        </section>
      </section>}

      {tab === 'associacoes' && <section className="association-layout">
        <form className="panel form-panel association-form" onSubmit={associate}><div className="panel-heading"><div><p className="eyebrow">RELACIONAMENTO N:N</p><h3>Vincular registros</h3></div><span className="step-number">03</span></div>
          <p className="helper">Um produto pode ter vários fornecedores, e um fornecedor pode oferecer vários produtos.</p>
          <label>Produto<select required value={produtoId} onChange={e => setProdutoId(e.target.value)}><option value="">Selecione um produto</option>{produtos.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></label>
          <label>Fornecedor<select required value={fornecedorId} onChange={e => setFornecedorId(e.target.value)}><option value="">Selecione um fornecedor</option>{fornecedores.map(f => <option key={f.id} value={f.id}>{f.nome}</option>)}</select></label>
          <button className="primary" type="submit" disabled={!produtoId || !fornecedorId}>Criar associação</button>
          {(!produtos.length || !fornecedores.length) && <small className="hint">Cadastre ao menos um produto e um fornecedor para criar vínculos.</small>}
        </form>
        <section className="panel list-panel"><div className="panel-heading"><div><p className="eyebrow">RELACIONAMENTOS</p><h3>Associações ativas <span className="count">{associacoes.length}</span></h3></div></div>
          {associacoes.length === 0 ? <Empty text="Ainda não existem associações."/> : <div className="association-list">{associacoes.map(a => <div className="association-row" key={`${a.produto_id}-${a.fornecedor_id}`}><div className="link-icon">↔</div><div className="association-names"><strong>{a.produto_nome}</strong><small>fornecido por</small><strong>{a.fornecedor_nome}</strong></div><button className="icon-btn danger" onClick={() => removeAssociation(a)}>Desvincular</button></div>)}</div>}
        </section>
      </section>}
      <footer>Projeto Integrador · Faculdade GRAN <span>Backend Node.js · Frontend React.js · Banco SQLite</span></footer>
    </main>
  </div>;
}

function Empty({ text }) { return <div className="empty-state"><span>◇</span><p>{text}</p></div>; }
export default App;
