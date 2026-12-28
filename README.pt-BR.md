# ÁUREA · visita 3D da construção ao apartamento

Demonstração conceitual do portfólio Katoya, baseada no projeto original de Pedro. O passeio atual mostra terreno, desenho, fundações, construção dos vinte pavimentos, fachada, lobby, elevador, living, jantar e cozinha.

A construção usa geometria 3D em tempo real. A rolagem controla as etapas; **Explorar em 3D** permite girar e aproximar o edifício. **Ver timelapse** reproduz automaticamente a sequência de construção. Há camadas de arquitetura, estrutura e instalações, além de movimento reduzido e conteúdo alternativo.

## Executar

Use Node 22.12+ ou outra versão compatível com Vite 8.

```sh
npm ci
npm test
npm run dev
```

Desenvolvimento: `http://localhost:4180`. Para gerar a versão estática:

```sh
npm run build
npm run preview
```

## Revisão do Pedro

- [Entrega técnica, arquivos, validação e limites](docs/AUREA-3D-HANDOFF.md).
- [Sugestões: quatro suítes e tour completo pelo apartamento](docs/AUREA-PROXIMOS-PASSOS.md).
- [Capturas e verificações](docs/qa/realtime-3d-20261216/).
- [Fonte Blender do prédio](models/source/aurea-construction-pbr.blend).
- [Documentação histórica da implementação original](docs/ARQUITETURA-ORIGINAL.md).

O ponto de entrada atual é `src/journey/main.js`. Os módulos anteriores de `src/world`, `src/core` e `src/seq` permanecem como referência; seus parâmetros de benchmark e conclusões de desempenho não comprovam o desempenho desta revisão.

## Limites atuais

Áurea e Prumo são conceitos demonstrativos, não um imóvel em oferta ou projeto executivo. O edifício foi reconstruído visualmente, sem levantamento arquitetônico medido. Planta e GLBs ainda precisam ser compatibilizados; as quatro suítes constam na planta legada, mas ainda não integram o tour 3D atual. O acabamento em tempo real não equivale integralmente aos renders estáticos.

O formulário permite apenas pré-visualizar um pedido; não envia dados nem confirma atendimento. Esta revisão não inclui credenciais, contas, pagamentos, backend comercial ou publicação automática no domínio do Pedro.
