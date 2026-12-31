require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
app.use(cors());
app.use(express.json());

const asyncRoute = (handler) => (req, res, next) => {
  try { handler(req, res, next); } catch (error) { next(error); }
};

function validarProduto(body) {
  if (!body.nome || !String(body.nome).trim()) return 'O nome do produto é obrigatório.';
  const preco = Number(body.preco ?? 0);
  if (!Number.isFinite(preco) || preco < 0) return 'O preço deve ser um número maior ou igual a zero.';
  return null;
}
function validarFornecedor(body) {
  if (!body.nome || !String(body.nome).trim()) return 'O nome do fornecedor é obrigatório.';
  return null;
}

app.get('/api/health', (req, res) => res.json({ status: 'ok', mensagem: 'API em funcionamento' }));

// PRODUTOS — CRUD
app.get('/api/produtos', asyncRoute((req, res) => {
  res.json(db.prepare('SELECT * FROM produtos ORDER BY id DESC').all());
}));
app.get('/api/produtos/:id', asyncRoute((req, res) => {
  const item = db.prepare('SELECT * FROM produtos WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ erro: 'Produto não encontrado.' });
  res.json(item);
}));
app.post('/api/produtos', asyncRoute((req, res) => {
  const erro = validarProduto(req.body);
  if (erro) return res.status(400).json({ erro });
  const result = db.prepare(`
    INSERT INTO produtos (nome, descricao, preco, codigo_barras)
    VALUES (?, ?, ?, ?)
  `).run(String(req.body.nome).trim(), req.body.descricao || '', Number(req.body.preco ?? 0), req.body.codigo_barras || '');
  res.status(201).json(db.prepare('SELECT * FROM produtos WHERE id = ?').get(result.lastInsertRowid));
}));
app.put('/api/produtos/:id', asyncRoute((req, res) => {
  const erro = validarProduto(req.body);
  if (erro) return res.status(400).json({ erro });
  const result = db.prepare(`
    UPDATE produtos SET nome = ?, descricao = ?, preco = ?, codigo_barras = ? WHERE id = ?
  `).run(String(req.body.nome).trim(), req.body.descricao || '', Number(req.body.preco ?? 0), req.body.codigo_barras || '', req.params.id);
  if (!result.changes) return res.status(404).json({ erro: 'Produto não encontrado.' });
  res.json(db.prepare('SELECT * FROM produtos WHERE id = ?').get(req.params.id));
}));
app.delete('/api/produtos/:id', asyncRoute((req, res) => {
  const result = db.prepare('DELETE FROM produtos WHERE id = ?').run(req.params.id);
  if (!result.changes) return res.status(404).json({ erro: 'Produto não encontrado.' });
  res.status(204).send();
}));

// FORNECEDORES — CRUD
app.get('/api/fornecedores', asyncRoute((req, res) => {
  res.json(db.prepare('SELECT * FROM fornecedores ORDER BY id DESC').all());
}));
app.get('/api/fornecedores/:id', asyncRoute((req, res) => {
  const item = db.prepare('SELECT * FROM fornecedores WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ erro: 'Fornecedor não encontrado.' });
  res.json(item);
}));
app.post('/api/fornecedores', asyncRoute((req, res) => {
  const erro = validarFornecedor(req.body);
  if (erro) return res.status(400).json({ erro });
  const result = db.prepare(`
    INSERT INTO fornecedores (nome, cnpj, endereco, contato) VALUES (?, ?, ?, ?)
  `).run(String(req.body.nome).trim(), req.body.cnpj || '', req.body.endereco || '', req.body.contato || '');
  res.status(201).json(db.prepare('SELECT * FROM fornecedores WHERE id = ?').get(result.lastInsertRowid));
}));
app.put('/api/fornecedores/:id', asyncRoute((req, res) => {
  const erro = validarFornecedor(req.body);
  if (erro) return res.status(400).json({ erro });
  const result = db.prepare(`
    UPDATE fornecedores SET nome = ?, cnpj = ?, endereco = ?, contato = ? WHERE id = ?
  `).run(String(req.body.nome).trim(), req.body.cnpj || '', req.body.endereco || '', req.body.contato || '', req.params.id);
  if (!result.changes) return res.status(404).json({ erro: 'Fornecedor não encontrado.' });
  res.json(db.prepare('SELECT * FROM fornecedores WHERE id = ?').get(req.params.id));
}));
app.delete('/api/fornecedores/:id', asyncRoute((req, res) => {
  const result = db.prepare('DELETE FROM fornecedores WHERE id = ?').run(req.params.id);
  if (!result.changes) return res.status(404).json({ erro: 'Fornecedor não encontrado.' });
  res.status(204).send();
}));

// ASSOCIAÇÃO PRODUTO/FORNECEDOR — muitos para muitos
const associacoes = `
  SELECT pf.produto_id, p.nome AS produto_nome, pf.fornecedor_id,
         f.nome AS fornecedor_nome, pf.criado_em
  FROM produto_fornecedor pf
  JOIN produtos p ON p.id = pf.produto_id
  JOIN fornecedores f ON f.id = pf.fornecedor_id
`;
app.get('/api/associacoes', asyncRoute((req, res) => {
  res.json(db.prepare(associacoes + ' ORDER BY p.nome, f.nome').all());
}));
app.get('/api/associacoes/produto/:produtoId', asyncRoute((req, res) => {
  res.json(db.prepare(associacoes + ' WHERE pf.produto_id = ? ORDER BY f.nome').all(req.params.produtoId));
}));
app.get('/api/associacoes/fornecedor/:fornecedorId', asyncRoute((req, res) => {
  res.json(db.prepare(associacoes + ' WHERE pf.fornecedor_id = ? ORDER BY p.nome').all(req.params.fornecedorId));
}));
app.post('/api/associacoes', asyncRoute((req, res) => {
  const produtoId = Number(req.body.produto_id);
  const fornecedorId = Number(req.body.fornecedor_id);
  if (!Number.isInteger(produtoId) || !Number.isInteger(fornecedorId)) {
    return res.status(400).json({ erro: 'Informe produto_id e fornecedor_id válidos.' });
  }
  const produto = db.prepare('SELECT id FROM produtos WHERE id = ?').get(produtoId);
  const fornecedor = db.prepare('SELECT id FROM fornecedores WHERE id = ?').get(fornecedorId);
  if (!produto || !fornecedor) return res.status(404).json({ erro: 'Produto ou fornecedor não encontrado.' });
  try {
    db.prepare('INSERT INTO produto_fornecedor (produto_id, fornecedor_id) VALUES (?, ?)').run(produtoId, fornecedorId);
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_PRIMARYKEY') return res.status(409).json({ erro: 'Esta associação já existe.' });
    throw error;
  }
  res.status(201).json(db.prepare(associacoes + ' WHERE pf.produto_id = ? AND pf.fornecedor_id = ?').get(produtoId, fornecedorId));
}));
app.delete('/api/associacoes/:produtoId/:fornecedorId', asyncRoute((req, res) => {
  const result = db.prepare('DELETE FROM produto_fornecedor WHERE produto_id = ? AND fornecedor_id = ?')
    .run(req.params.produtoId, req.params.fornecedorId);
  if (!result.changes) return res.status(404).json({ erro: 'Associação não encontrada.' });
  res.status(204).send();
}));

// ESTOQUE — saldo calculado a partir das entradas e saídas.
const saldosSQL = `
  SELECT p.id AS produto_id, p.nome,
    COALESCE(SUM(CASE WHEN m.tipo = 'entrada' THEN m.quantidade ELSE 0 END), 0) AS entradas,
    COALESCE(SUM(CASE WHEN m.tipo = 'saida' THEN m.quantidade ELSE 0 END), 0) AS saidas,
    COALESCE(SUM(CASE WHEN m.tipo = 'entrada' THEN m.quantidade ELSE -m.quantidade END), 0) AS saldo
  FROM produtos p LEFT JOIN movimentacoes m ON m.produto_id = p.id
`;
app.get('/api/estoque/resumo', asyncRoute((req, res) => {
  res.json(db.prepare(saldosSQL + ' GROUP BY p.id ORDER BY p.nome').all());
}));

const registrarMovimentacao = db.transaction((produtoId, tipo, quantidade) => {
  if (!db.prepare('SELECT id FROM produtos WHERE id = ?').get(produtoId)) {
    return { status: 404, erro: 'Produto não encontrado.' };
  }
  const saldo = db.prepare(saldosSQL + ' WHERE p.id = ? GROUP BY p.id').get(produtoId).saldo;
  if (tipo === 'saida' && quantidade > saldo) {
    return { status: 409, erro: 'Saldo insuficiente para esta saída.' };
  }
  const result = db.prepare('INSERT INTO movimentacoes (produto_id, tipo, quantidade) VALUES (?, ?, ?)')
    .run(produtoId, tipo, quantidade);
  return { status: 201, item: db.prepare('SELECT * FROM movimentacoes WHERE id = ?').get(result.lastInsertRowid) };
});
app.post('/api/movimentacoes', asyncRoute((req, res) => {
  const { produto_id, tipo, quantidade } = req.body || {};
  if (!Number.isSafeInteger(produto_id) || produto_id < 1 ||
      !['entrada', 'saida'].includes(tipo) || !Number.isSafeInteger(quantidade) || quantidade < 1) {
    return res.status(400).json({ erro: 'Informe produto_id positivo, tipo entrada ou saida e quantidade inteira positiva.' });
  }
  const resultado = registrarMovimentacao(produto_id, tipo, quantidade);
  if (resultado.erro) return res.status(resultado.status).json({ erro: resultado.erro });
  res.status(201).json(resultado.item);
}));

app.use((req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));
app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ erro: 'Erro interno do servidor.' });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
