# Hub Central 16.0

> Registro histórico. O [Hub Media 2.0](MEDIA_VPS.md) substituiu as telas de reprodução pela administração da VPS e do Storage Box.

Ponto de retorno anterior ao trabalho: `retorno-pre-hub-central-16.0`. Para comparar versões, use `git diff retorno-pre-hub-central-16.0 HEAD`. Uma reversão de código não exporta ou recupera mídias locais.

## Vinte frentes e como conferir

1. **Hub Media** na dock e em /media. A visão geral reúne o acervo do perfil ativo.
2. **Hub Music** em /music. Importe áudio, organize playlists, confira a fila e use letras LRC, equalizador e temporizador em um navegador compatível.
3. **Hub Cinema** em /cinema. Edite episódios, carregue legendas WebVTT e retome do ponto salvo. Picture-in-picture e transmissão dependem do dispositivo.
4. **Arquivos** em /media/files. Importe pastas, confira duplicações, vincule produtos, recupere versões dos metadados ou restaure da lixeira.
5. **Servidores** em /media/servers. O proprietário pode parear a ponte opcional para Jellyfin, Navidrome e Audiobookshelf. Siga [a instalação](MEDIA_VPS.md).
6. **Perfis e dispositivos** em /media/profiles. Troque de perfil e confira o acervo em duas guias. Perfis organizam a mesma conta e não oferecem isolamento de segurança entre seus usuários.
7. **DaVinci**. Ensaie uma proposta de mídia na homologação. A IA futura propõe ações para revisão pelo usuário.
8. **Central de negócios → Automações**. Edite o mapa de etapas e ensaie os caminhos. Solicitações externas ou financeiras sujeitas a revisão continuam manuais.
9. **Financeiro → Inteligência financeira**. Consulte custos de aquisição, dependência de fornecedores e retorno. Verifique os vínculos de ofertas e despesas antes de interpretar saldos por nicho.
10. **Conhecimento** em /operations?tab=knowledge. Revise evidências e conflitos antes de exportar memórias aprovadas para o AI Memory do Akita.
11. **Homologação** em /operations?tab=homologation. Confira diagnósticos e a preparação de backup. O marcador de integridade não substitui um ensaio de restauração. Veja [operações e IA](../deploy/operations-gateway/HUB_16.md).
12. **Desempenho**. Carregamento sob demanda, índice em memória para resolver filas e paginação no player.
13. **Estabilidade**. Exercícios automatizados de fila com 10 mil itens e de continuidade da TV com oito horas simuladas. Para medir GPU e memória reais, mantenha a TV aberta durante um turno no dispositivo de destino.
14. **Office**. Observe expressões e objetos nas conversas e reuniões curtas. O Modo Vida permanece local.
15. **Interações**. Os gestos de diálogo dependem da proximidade e alternam entre interlocutores.
16. **Equipe de apoio**. Rotinas de limpeza, reposição, entrega e manutenção variam por ambiente. A limpeza aguarda a liberação das mesas.
17. **Transporte**. Os horários nos pontos acompanham o percurso dos ônibus.
18. **Ambiente musical e cinema**. Ative a opção de refletir a reprodução em Perfis e dispositivos. A TV e o Office recebem somente áudio, vídeo ou inativo como indicação, sem conteúdo, nome ou URL.
19. **Histórias da TV**. Sequências locais preservam duplas e admitem desfechos conforme a chuva.
20. **Execução contínua**. Limites de população e vínculos, recálculo de rotas ao mudar de tarefa ou após obstrução e expiração de sinais de reprodução.

## Dados e limites

O acervo local usa IndexedDB por usuário, organização e perfil no navegador. Mantenha os originais em outro local. Limpeza de dados, perda do dispositivo ou limites de armazenamento podem apagar a cópia. Perfis não são sincronizados pela VPS. O streaming remoto é independente da coleção local. A ativação de serviços externos exige instalação, credenciais e testes com os serviços reais.

Para incluir a validação de vídeo no Playwright, defina HUB_VIDEO_TEST com o caminho de um WebM reproduzível de 30 segundos. O teste de áudio gera o próprio WAV. Use emuladores Auth e Firestore, sem dados de produção.
