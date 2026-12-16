# Áurea — quartos e tour completo do apartamento

Solicitação de Eduardo em 16/12/2026, preparada para a revisão técnica do Pedro. Estas são sugestões para a próxima implementação; o pacote atual mantém o tour social existente.

## 1. Conciliar planta, torre e apartamento

Antes de acrescentar ambientes, escolher uma planta de referência única e compatibilizar fachadas, janelas, varanda, pilares, elevador e circulação. Há diferenças de medidas entre `src/data/layout.js` e os GLBs reconstruídos. O apartamento visitado deve caber no pavimento mostrado durante a construção. Não anunciar áreas exatas enquanto planta e modelo não forem reconciliados.

**Aceite:** planta e 3D mostram os mesmos ambientes, aberturas e conexões; nenhuma câmera atravessa paredes ou muda de escala ao sair do elevador.

## 2. Modelar os quartos e as áreas íntimas

Manter as quatro suítes propostas na planta: suíte master e suítes 2, 3 e 4. Criar geometria completa, com cama, cabeceira, armários, cortinas, luminárias, portas e janelas. Integrar closet e banheiros somente se couberem na planta consolidada. Dar personalidade a cada ambiente sem transformar os quatro quartos em cópias idênticas.

Priorizar primeiro uma suíte master com acabamento aprovado; depois estender a linguagem às demais. Usar proporções coerentes, materiais com escala correta e iluminação natural compatível com a orientação das janelas. Não representar os cômodos apenas com imagens planas diante da câmera.

**Aceite:** cada suíte é reconhecível, possui entrada acessível e mantém qualidade equivalente à área social quando vista por mais de um ângulo.

## 3. Criar um tour guiado completo

Percurso sugerido, a ajustar após consolidar a planta:

**Elevador → hall privativo → living → varanda → jantar → cozinha → circulação íntima → suíte master → suítes 2, 3 e 4 → home office/estar íntimo → retorno à área social.**

Manter a rolagem como controle principal, com trechos de observação em cada ambiente, ritmo mais lento nas curvas e aceleração suave. A câmera deve passar pelos vãos das portas, à altura dos olhos, sem cortes inesperados, atravessamentos ou mudanças bruscas de lente. Voltar a rolagem precisa refazer o mesmo percurso.

Adicionar seletor por ambiente, controles anterior/próximo e indicação discreta da posição na planta. A navegação direta e a rolagem devem usar o mesmo estado, para o usuário não voltar involuntariamente ao início. Exploração manual limitada para olhar os detalhes pode ser oferecida como opção, preservando o passeio guiado como padrão.

**Aceite:** todos os ambientes ficam acessíveis por rolagem, seletor e teclado; avançar, pausar e voltar não muda a disposição do apartamento.

## 4. Elevar o realismo sem perder fluidez

Revisar iluminação indireta e sombras de contato dos interiores; ajustar rugosidade, reflexos, normal maps, tecidos e vidro. Usar fotos/referências para escala e composição, mantendo uma arquitetura coerente. Reduzir o aspecto repetitivo do entorno e melhorar árvores, calçadas e transição entre exterior e lobby.

Carregar os quartos progressivamente, compartilhar materiais quando apropriado e avaliar texturas KTX2 e compressão de geometria somente após validar compatibilidade e qualidade. Fazer comparação visual antes/depois nas mesmas câmeras. Não gastar créditos de serviços de mídia sem nova autorização.

**Aceite:** qualidade aprovada por Eduardo em vistas definidas; relato de tamanho transferido, tempo de carregamento, memória e fluidez em computador e celular físico. Metas de desempenho devem ser propostas e medidas, não presumidas.

## 5. Fechar acessibilidade e revisão

Manter “Reduzir movimento”, imagens alternativas por ambiente, foco visível, controles por teclado/toque e opção de ir diretamente ao conteúdo institucional. Conferir 375, 768 e 1280 px e tela de baixa altura; testar perda de conexão e falha de carregamento de um quarto.

Entregar capturas dos quatro quartos, um registro do percurso completo e a lista de eventuais pendências. A integração na principal e a publicação definitiva ficam para a revisão do Pedro; quartos e novas etapas não devem ser marcados como prontos antes dessa verificação.
