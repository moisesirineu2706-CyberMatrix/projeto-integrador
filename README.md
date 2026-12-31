# Projeto Integrador — Gestão de Produtos e Fornecedores

Aplicação Full Stack baseada no texto de apoio da disciplina. O sistema permite cadastrar, consultar, editar e excluir produtos e fornecedores, além de gerenciar a associação muitos-para-muitos entre eles.

## Tecnologias
- Backend: Node.js, Express e SQLite (`better-sqlite3`)
- Frontend: React.js (Create React App) e Axios
- Testes das rotas: Insomnia ou Postman
- Versionamento: Git

## Requisitos
- Node.js LTS e npm instalados
- Git (opcional, para versionamento)

## Estrutura
```text
projeto-integrador/
├── backend/
│   ├── src/
│   │   ├── database.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   ├── App.js
│   │   ├── App.css
│   │   └── index.js
│   └── package.json
└── README.md
```

## 1. Executar o backend
Abra um terminal na pasta `backend` e execute:

```bash
npm install
cp .env.example .env
npm run dev
```

No Windows PowerShell, se `cp` não funcionar, use:
```powershell
Copy-Item .env.example .env
```

API disponível em `http://localhost:3001`. O banco `database.sqlite` é criado automaticamente na primeira execução.

## 2. Executar o frontend
Em outro terminal:
```bash
cd frontend
npm install
npm start
```
O React será aberto em `http://localhost:3000`.

## 3. Rotas da API

### Produtos
| Método | Rota | Ação |
|---|---|---|
| GET | `/api/produtos` | Lista produtos |
| GET | `/api/produtos/:id` | Consulta produto |
| POST | `/api/produtos` | Cria produto |
| PUT | `/api/produtos/:id` | Atualiza produto |
| DELETE | `/api/produtos/:id` | Exclui produto |

Campos: `nome` (obrigatório), `descricao`, `preco` (número maior ou igual a zero), `codigo_barras`.

Exemplo de corpo POST:
```json
{
  "nome": "Teclado USB",
  "descricao": "Teclado padrão ABNT2",
  "preco": 89.9,
  "codigo_barras": "7891234567890"
}
```

### Fornecedores
| Método | Rota | Ação |
|---|---|---|
| GET | `/api/fornecedores` | Lista fornecedores |
| GET | `/api/fornecedores/:id` | Consulta fornecedor |
| POST | `/api/fornecedores` | Cria fornecedor |
| PUT | `/api/fornecedores/:id` | Atualiza fornecedor |
| DELETE | `/api/fornecedores/:id` | Exclui fornecedor |

Campos: `nome` (obrigatório), `cnpj`, `endereco`, `contato`.

### Associação Produto/Fornecedor
| Método | Rota | Ação |
|---|---|---|
| GET | `/api/associacoes` | Lista associações |
| GET | `/api/associacoes/produto/:produtoId` | Fornecedores de um produto |
| GET | `/api/associacoes/fornecedor/:fornecedorId` | Produtos de um fornecedor |
| POST | `/api/associacoes` | Associa produto e fornecedor |
| DELETE | `/api/associacoes/:produtoId/:fornecedorId` | Desfaz associação |

Exemplo de corpo POST:
```json
{ "produto_id": 1, "fornecedor_id": 1 }
```

A tabela de associação possui chave primária composta para impedir vínculos duplicados. Ao excluir produto ou fornecedor, seus vínculos são removidos automaticamente.

## 4. Testes rápidos no Insomnia
1. Crie uma requisição `POST http://localhost:3001/api/produtos` com o JSON de exemplo.
2. Crie um fornecedor em `POST http://localhost:3001/api/fornecedores`.
3. Associe os registros em `POST http://localhost:3001/api/associacoes`.
4. Consulte `GET /api/associacoes` e as rotas de consulta por produto/fornecedor.
5. Teste atualização (`PUT`) e exclusão (`DELETE`).

Todas as rotas usam JSON. Erros de validação retornam status HTTP apropriados e uma mensagem no campo `erro`.

## 5. Git e GitHub
Na raiz do projeto:
```bash
git init
git add .
git commit -m "Projeto integrador: gestão de produtos e fornecedores"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/SEU-REPOSITORIO.git
git push -u origin main
```

## Observações
- Este projeto é uma implementação funcional dos requisitos descritos no material de apoio; nomes de campos e rotas foram definidos para tornar a API consistente.
- O SQLite é adequado para desenvolvimento e demonstração acadêmica. Para produção, avalie autenticação, autorização, logs, backups e um banco gerenciado.
# Novos serviços de estoque

O sistema registra entradas e saídas por produto e calcula os saldos.
Na interface, abra a aba Estoque após cadastrar um produto.

| Método | Rota | Finalidade |
| --- | --- | --- |
| POST | /api/movimentacoes | Registrar entrada ou saída |
| GET | /api/estoque/resumo | Consultar entradas, saídas e saldo por produto |

Para registrar, envie JSON com `produto_id` (ID existente), `tipo` (entrada ou saida) e `quantidade` (inteiro positivo). Uma saída maior que o saldo retorna 409. Produtos sem movimentação começam com saldo zero.

Para executar o teste automatizado local, dentro de backend, use `npm run test:estoque`. O teste utiliza um banco temporário.

