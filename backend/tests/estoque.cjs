const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

async function testar() {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'gran-estoque-'));
  const porta = 19000 + Math.floor(Math.random() * 10000);
  const servidor = spawn(process.execPath, [path.join(__dirname, '../src/server.js')], {
    env: { ...process.env, PORT: String(porta), SQLITE_PATH: path.join(pasta, 'teste.sqlite') },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let saida = '';
  servidor.stderr.on('data', d => { saida += d; });
  const base = `http://127.0.0.1:${porta}/api`;
  const chamada = async (rota, metodo = 'GET', dados) => {
    const resposta = await fetch(base + rota, { method: metodo, headers: { 'Content-Type': 'application/json' }, body: dados === undefined ? undefined : JSON.stringify(dados) });
    return { status: resposta.status, dados: await resposta.json() };
  };
  try {
    let iniciou = false;
    for (let i = 0; i < 80; i++) {
      if (servidor.exitCode !== null) throw Error(saida || 'Servidor encerrou.');
      try { if ((await chamada('/health')).status === 200) { iniciou = true; break; } } catch {}
      await new Promise(r => setTimeout(r, 100));
    }
    assert.ok(iniciou, 'Servidor não iniciou.');
    const produto = await chamada('/produtos', 'POST', { nome: 'Leite de teste', preco: 5 });
    assert.equal(produto.status, 201);
    const id = produto.dados.id;
    const entrada = await chamada('/movimentacoes', 'POST', { produto_id: id, tipo: 'entrada', quantidade: 12 });
    assert.equal(entrada.status, 201);
    const saidaRegistro = await chamada('/movimentacoes', 'POST', { produto_id: id, tipo: 'saida', quantidade: 4 });
    assert.equal(saidaRegistro.status, 201);
    const resumo = await chamada('/estoque/resumo');
    assert.equal(resumo.status, 200);
    assert.deepEqual(resumo.dados.find(p => p.produto_id === id), { produto_id: id, nome: 'Leite de teste', entradas: 12, saidas: 4, saldo: 8 });
    assert.equal((await chamada('/movimentacoes', 'POST', { produto_id: id, tipo: 'saida', quantidade: 9 })).status, 409);
    assert.equal((await chamada('/movimentacoes', 'POST', { produto_id: id, tipo: 'entrada', quantidade: 0 })).status, 400);
    console.log('OK: entrada, saída, resumo e regras de quantidade verificados.');
  } finally {
    servidor.kill();
    await new Promise(resolve => { if (servidor.exitCode !== null) resolve(); else servidor.once('exit', resolve); });
    fs.rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
testar().catch(e => { console.error(e); process.exitCode = 1; });
