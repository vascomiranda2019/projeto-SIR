# VianaUnbound

> Projeto de Sistemas de Informação em Rede (SIR) · 2026/27

Aplicação web colaborativa para descobrir e partilhar percursos e atividades outdoor em Viana do Castelo. A comunidade reporta o estado dos percursos, organiza atividades de grupo e recebe alertas em tempo real quando uma atividade é cancelada.

## Problema
A informação sobre itinerários outdoor, o seu estado atual, as condições meteorológicas e as atividades em grupo está desatualizada e dispersa. Isto dificulta a descoberta de novos percursos, a ligação à comunidade local e a socialização entre pessoas com interesses comuns.

## Estado do desenvolvimento
| Parte | Conteúdo | Estado |
|---|---|---|
| 1 | Servidor, contas e gestão de utilizadores, tratamento de erros, deployment | Concluída |
| 2 | Percursos, reportes de estado, atividades de grupo, meteorologia, tempo real | Em desenvolvimento |
| 3 | Frontend: mapa, listas, formulários, conversa e alertas | Em desenvolvimento |

## Funcionalidades implementadas
- **Contas:** registo, início de sessão e sessão persistente com JWT.
- **Gestão de utilizadores:** consultar a conta, alterar o nome, alterar a palavra-passe e apagar a conta.
- **Percursos e atividades (Parte 2):** percursos com reportes de estado, atividades de grupo (criar, inscrever, sair e cancelar), meteorologia e conversa em tempo real por atividade.
- **Segurança:** palavras-passe guardadas só como hash (bcrypt), limite de tentativas falhadas, validação de todos os dados de entrada e erros sempre em JSON.

## Stack
| Camada | Tecnologia |
|---|---|
| Backend | Node.js + Express (API RESTful) |
| Base de dados | MongoDB (Mongoose) |
| Tempo real | Socket.IO |
| Frontend | A definir pela Parte 3 (o pitch prevê Ionic) |

## Estrutura do repositório
```
backend/
  src/
    app.js          cria o Express e o Socket.IO
    server.js       liga ao MongoDB e arranca o servidor
    config/         variáveis de ambiente
    models/         User, Trail, Activity, Message
    routes/         auth, trails, activities, weather
    sockets/        eventos de tempo real (Socket.IO)
    middleware/     autenticação e tratamento de erros
  scripts/seed.js   dados de demonstração de Viana do Castelo
  test/             testes de integração
docs/               documentação por fase, evidências e uso de IA
render.yaml         configuração do deployment no Render
```

## Como correr localmente
É preciso Node.js 20 ou superior e um MongoDB (local ou [MongoDB Atlas](https://www.mongodb.com/atlas)).

```bash
cp .env.example .env        # preencher JWT_SECRET e SEED_PASSWORD
cd backend
npm install
npm run seed                # opcional: cria dados de demonstração
npm run dev                 # http://localhost:3000/api/health
```

As contas de demonstração são `ana@example.com`, `rui@example.com` e `tiago@example.com`, com a palavra-passe definida em `SEED_PASSWORD`.

O `seed` apaga os dados existentes (contas, percursos, atividades e mensagens). Por segurança, só corre numa base de dados local (`localhost` ou `127.0.0.1`). Para o correr noutra, é preciso `npm run seed -- --force`.

### Variáveis de ambiente
| Variável | Obrigatória | Descrição |
|---|---|---|
| `JWT_SECRET` | Sim | Texto longo e aleatório (32 ou mais caracteres) para assinar as sessões. Sem ele o servidor não arranca. |
| `MONGODB_URI` | Não | Ligação ao MongoDB. Por omissão, `mongodb://localhost:27017/vianaunbound`. |
| `PORT` | Não | Porta do servidor. Por omissão, 3000. |
| `CLIENT_URL` | Não | Origens autorizadas a usar a API, separadas por vírgulas. Sem valor, aceita qualquer origem. |
| `TRUST_PROXY` | Só em produção | `1` quando o servidor está atrás de um proxy (Render), para o limite de tentativas usar o IP real. |
| `SEED_PASSWORD` | Só para o seed | Palavra-passe das contas de demonstração (6 a 72 caracteres). |

## Testes
Os testes de integração cobrem as contas (registo, login, validação, gestão de utilizadores e limite de tentativas) e a integração com a Parte 2. Usam uma base de dados à parte, cujo nome tem de conter `test`.

Linux e macOS:
```bash
cd backend
MONGODB_URI=mongodb://localhost:27017/vianaunbound_test npm test
```

Windows (PowerShell):
```powershell
cd backend
$env:MONGODB_URI="mongodb://localhost:27017/vianaunbound_test"; npm test
```

## API
A sessão é enviada no cabeçalho `Authorization: Bearer <token>`. Todos os erros vêm em JSON no formato `{ "error": "mensagem" }`.

| Método | Rota | Sessão | Corpo | Resposta |
|---|---|---|---|---|
| GET | `/api/health` | | | `200 { status: "ok" }` |
| POST | `/api/auth/register` | | `{ name, email, password }` | `201 { token, user }` |
| POST | `/api/auth/login` | | `{ email, password }` | `200 { token, user }` |
| GET | `/api/auth/me` | sim | | `200 { user }` |
| PATCH | `/api/auth/me` | sim | `{ name }` | `200 { token, user }` |
| PUT | `/api/auth/password` | sim | `{ currentPassword, newPassword }` | `200 { token, user }` |
| DELETE | `/api/auth/me` | sim | `{ password }` | `204` |

As rotas de percursos (`/api/trails`), atividades (`/api/activities`) e meteorologia (`/api/weather`), e os eventos de tempo real, são da Parte 2.

Códigos de erro: `400` dados inválidos, `401` sem sessão ou credenciais erradas, `403` palavra-passe atual errada, `404` rota inexistente, `409` email já registado, `413` pedido demasiado grande, `429` demasiadas tentativas falhadas.

**Regras de validação:** nome com 1 a 60 caracteres; email com formato válido, guardado em minúsculas e sem espaços; palavra-passe com 6 a 72 caracteres. O limite de tentativas é de 20 pedidos falhados por IP em 15 minutos, no registo, no login, na mudança de palavra-passe e no apagar da conta.

## Deployment
O ficheiro `render.yaml` configura o serviço no [Render](https://render.com). A base de dados fica no [MongoDB Atlas](https://www.mongodb.com/atlas) (plano gratuito).

1. No MongoDB Atlas, criar um cluster gratuito, um utilizador da base de dados e, em Network Access, permitir `0.0.0.0/0`. Copiar a connection string.
2. No Render, escolher **New → Blueprint** e ligar este repositório. O Render lê o `render.yaml` e gera o `JWT_SECRET` sozinho.
3. Preencher `MONGODB_URI` com a connection string do Atlas e `CLIENT_URL` com o URL do frontend.
4. Confirmar que `https://<nome>.onrender.com/api/health` responde `{"status":"ok"}`.

Cada merge na `main` faz um novo deploy automático. No plano gratuito, o serviço adormece ao fim de alguns minutos sem uso e o primeiro pedido demora 30 a 60 segundos.

## Limitações conhecidas
- O token de sessão vale 7 dias e não pode ser revogado: terminar a sessão apaga-o só no cliente, e mudar a palavra-passe não invalida tokens já emitidos.
- O registo indica se um email já tem conta (necessário para o utilizador perceber o erro).

## Fluxo de trabalho
Ver [CONTRIBUTING.md](CONTRIBUTING.md): uma branch por funcionalidade e integração por Pull Request.

## Fases e documentação
| Fase | Pasta |
|---|---|
| 1. Pitch inicial | [docs/fase1-pitch](docs/fase1-pitch) |
| 2. Desenvolvimento incremental | [docs/fase2-desenvolvimento](docs/fase2-desenvolvimento) |
| 3. Protótipo funcional + avaliação por pares | [docs/fase3-prototipo](docs/fase3-prototipo) |
| 4. Teste com utilizadores + pitch final | [docs/fase4-validacao](docs/fase4-validacao) |

Evidências de envolvimento da comunidade: [docs/evidencias](docs/evidencias) · Uso de IA: [docs/uso-ia](docs/uso-ia/README.md)

## Demo
- API: https://vianaunbound.onrender.com/api/health
- Credenciais de teste: _a definir_

## Equipa
| Nome | Nº | GitHub |
|---|---|---|
| Vasco Miranda | | [vascomiranda2019](https://github.com/vascomiranda2019) |
| Daniel Sousa | | [DanielSousa123](https://github.com/DanielSousa123) |
| Hugo | | [its-hugo](https://github.com/its-hugo) |
