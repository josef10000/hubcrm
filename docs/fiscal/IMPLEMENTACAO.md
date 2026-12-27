# Matriz de implementação 59–78

Decisões para uso próprio. O plano original descreve o destino do projeto. Esta matriz delimita a entrega atual. O ambiente publicado usa Vite, React, TypeScript, Vercel e Firestore. A VPS não é um requisito para a consulta interna.

| Ciclo | Entrega utilizável ou contrato | Ainda necessário |
|---|---|---|
| 59 | Uma entrada no Financeiro, mesma API e acesso do proprietário | Homologação técnica externa |
| 60 | Biblioteca com 74 referências, data e impressões digitais quando acessíveis | Revisar conteúdo, termos, legislação municipal e estadual |
| 61 | Cadastro por organização, CNPJ e mês, CNAE, UF, município, inscrições e regime existente | Verificar dados reais no cadastro oficial e demais estabelecimentos |
| 62 | Perfil da oferta ou SKU, código fiscal, natureza, destino, referência | Conferência da classificação e combinações por operação |
| 63 | Regras com fonte, vigência, jurisdição, versão, parecer e alertas | Revisão profissional e casos independentes por regra |
| 64 | MEI geral e estimativa do Simples nos anexos I–V. Fator R informativo em Tributos | Segregação, exceções e cálculo final de guias |
| 65 | IRPJ, adicional e CSLL sobre bases já determinadas | Formação de bases, ajustes, compensações e tributos específicos |
| 66 | Comparação de IBS e CBS por parâmetros fornecidos | Enquadramento, reduções e cronograma individual |
| 67 | XML NF-e e NFC-e, verificação básica, comparação com lançamento e controle de chave | XSD, assinatura, consulta de autorização, eventos, NFS-e e emissão |
| 68 | Agenda manual de obrigações e guias, prazos e recibos | Importar prazos oficiais e validar declarações |
| 69 | Cenários por mês, custo, resultado, diferença anualizada e projeção por limite | Não determina elegibilidade nem recomenda enquadramento |
| 70 | Registro de crédito potencial com fundamento e revisão | Análise individual e eventual recuperação externa |
| 71 | Bens com valor residual, vida útil, depreciação ou amortização linear | Baixas, reavaliações e lançamentos revisados |
| 72 | Pró-labore, aportes, distribuição e retenções manuais | Sem lançamento na conta da pessoa física ou acesso do agente ao Financeiro Pessoal |
| 73 | Diagnóstico de lacunas para revisão humana | Sem certificação ou nota automática de regularidade |
| 74 | Conferência de mudanças em páginas por hash | Agendamento e revisão humana de cada diferença |
| 75 | Histórico dos fechamentos novos com exportação, inclusive após reabertura | Sem restauração automática ou reconstituição de períodos antigos |
| 76 | Contrato de consulta desativado por padrão | Adaptadores, credenciais e homologação por serviço |
| 77 | Ferramenta finance.read existente, autorização e projeção restrita | Execução da VPS, modelo e conexão opcional à memória |
| 78 | Testes de fronteira, referência, permissões, histórico e volume | Ensaios com dados representativos e homologação fiscal |

## Decisões técnicas

1. A fonte de verdade continua sendo o livro em organizations/{org}/books58/{cnpj}_{mes}. Entradas pessoais, notas e chaves permanecem separadas. Novos documentos XML recebem reserva de chave única por organização e CNPJ. Não há indexação retroativa. Para reaproveitar cadastro, classificação e patrimônio, abra o mês seguinte e consulte o mês anterior encerrado. Confirme cada registro. Não copie prazos ou bases automaticamente.
2. Mantemos as entradas anteriores legíveis. A gravação usa versão otimista e a mesma transação para livro, auditoria e cópia de fechamento. Em livros grandes o cabeçalho aponta para partes binárias numeradas e o SHA-256 da serialização. Não é assinatura digital. O limite de 3,5 MB é preventivo. Há amplificação de leitura e escrita em volumes altos. A cópia de fechamento referencia arquivos já anexados. Preserve as subcoleções nos backups.
3. Antes de voltar à tag retorno-pre-59.0, suspenda gravações, faça backup e reconcilie ou converta os livros particionados em ambiente de teste. O código anterior não lê cabeçalhos paginados. A tag sozinha não restaura os dados.
4. O serviço PostgreSQL existente permanece o destino de migração. O codec já trata bytes. O arquivo deploy/data-service/fiscal78.sql é uma migração opcional de homologação para caixa de entrada e revisões. Use papel de serviço sem superusuário ou BYPASSRLS, conceda apenas os acessos necessários, valide isolamento e compare contagens, hashes, saldos e anexos antes do corte. O consumidor receiveFiscal78 exige escopo confiável externo e eventos normalizados em BRL com horário, competência, valor em centavos, fonte, referência e ID estável. Repetições divergentes são conflitos. Não há ingestão em produção nem escrituração a partir da fila.
5. Não armazene documentos no Git. Antes de trocar o armazenamento, testar restauração, criptografia, expiração de URLs, isolamento entre CNPJs, retenção legal e direitos dos titulares. O ZIP local não usa senha. Arquivos não são verificados por antivírus. Use somente fontes confiáveis.
