# VianaUnbound · Frontend

Protótipo de computador em Svelte 5 e Vite, inspirado nos mockups do projeto.

## Executar

Na pasta `frontend`, com Node.js instalado:

```powershell
npm.cmd install
npm.cmd run dev
```

Abre o endereço apresentado pelo Vite. Por omissão, o Vite encaminha os pedidos `/api` para `https://vianaunbound.onrender.com`. Para utilizar o backend local, define `VIANA_API_TARGET` no terminal antes de iniciar o Vite.

O backend precisa de uma instância MongoDB disponível. Sem ligação à API, o frontend apresenta o modo **Demonstração** com dados locais. Quando a API responde, passa a usar os dados reais. Após uma perda de ligação, os últimos dados recebidos permanecem visíveis.

## Funcionalidades

- Mapa com marcadores, percursos, deslocação e zoom. A vista geográfica utiliza mosaicos do OpenStreetMap e precisa de acesso à Internet. Existe também uma vista esquemática de demonstração.
- Pesquisa, filtros, ordenação e detalhes dos percursos.
- Meteorologia consultada na API para o local de partida.
- Listagem e detalhes de atividades e relatos da comunidade.
- Alertas de alterações detetadas por consultas periódicas à API.
- Percursos guardados neste navegador.
- Em demonstração, criação e cancelamento de atividades locais, inscrição e conversa local.
- Formulários de criação de percursos e atividades e de relato de estado.

Os formulários de criação e relato enviam dados para a API quando ligada. A API exige uma sessão para estas operações e o frontend ainda não tem ecrã de entrada. Sem sessão, a API pode recusar a submissão. As restantes ações de escrita em atividades e conversas continuam limitadas à demonstração. Os tipos de percurso são inferidos pelo nome quando o backend não fornece uma categoria.

O cancelamento pede um motivo obrigatório. O endpoint `POST /api/activities/:id/cancel` recebe `{ "reason": "..." }` e devolve a atividade com `cancellationReason`. O motivo tem até 500 caracteres.

## Compilar

```powershell
npm.cmd run build
npm.cmd run preview
```

A compilação é gerada em `dist/`. A adaptação específica a telemóvel fica para uma próxima etapa.
