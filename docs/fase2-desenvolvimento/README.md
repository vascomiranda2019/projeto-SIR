# Fase 2 — Desenvolvimento incremental

Marcar cada ponto só quando o Pull Request respetivo for aceite na `main`.

- [ ] Repositório configurado e trabalho organizado (issues, branches)
- [ ] Parte 1: servidor, autenticação e gestão de utilizadores
- [ ] Parte 2: percursos, reportes de estado, atividades de grupo e meteorologia
- [ ] Parte 2: tempo real (Socket.IO): alertas de cancelamento, atualizações e conversa de grupo
- [ ] Parte 3: frontend
- [ ] Testes automáticos a passar (`npm test`)
- [ ] Deployment com URL público
- [ ] Contactos intermédios com utilizadores

## Modelo de dados
- **User:** nome, email (único), hash da palavra-passe, datas de criação e alteração
- **Trail** (Parte 2): nome, descrição, tipo, dificuldade, distância, localização, autor, reportes de estado
- **Activity** (Parte 2): título, descrição, tipo, data, ponto de encontro, localização, percurso, máximo de participantes, organizador, participantes, estado, motivo do cancelamento
- **Message** (Parte 2): atividade, autor, texto
