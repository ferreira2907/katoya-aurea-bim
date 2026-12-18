# Áurea — entrega da visita 3D para revisão

## O que esta revisão entrega

A entrada do site passa a usar `src/journey/main.js`. O edifício é geometria GLB com materiais PBR: vinte andares revelados por etapas, guindaste, acabamentos, sombras, órbita e zoom. A rolagem mantém terreno, projeto, fundações, construção, fachada, lobby, elevador, living, jantar e cozinha. O botão “Ver timelapse” reproduz a construção em 3D; não reproduz a sequência 2D anterior.

Esta entrega parte do `main` de Pedro em `c6629d3a98b80ab72586da9793c8a309a371d9db`. A fonte funcional foi conferida no Site privado no commit `b1ac3ca623ca2021e1ea30aec2663d86b6f28546`. A branch é uma proposta para revisão; não altera automaticamente o `main` ou a hospedagem do Pedro.

## Rodar e validar

Requer Node.js compatível com Vite 8; usar Node 22.12+ ou uma versão posterior suportada pelo projeto.

```sh
npm ci
npm test
npm run build
npm run dev
```

O servidor de desenvolvimento usa a porta 4180. `index.html` e `interior.html` iniciam o mesmo passeio atual. A configuração padrão é estática; os arquivos de hospedagem e credenciais do Site privado não fazem parte deste pacote.

### Arquivos centrais

| Arquivo | Função |
| --- | --- |
| `src/journey/main.js` | Carregamento, renderização, capítulos, câmeras e troca de ambientes |
| `src/journey/timeline.js` | Intervalos e textos das dez etapas |
| `src/journey/construction-state.js` | Visibilidade determinística das peças da construção |
| `src/journey/explore.js` | Órbita, zoom, teclado e retorno ao passeio |
| `src/journey/environment.js`, `city.js` | Luz, sombras e entorno ilustrativo |
| `public/assets/reconstruction/` | Seis modelos usados no passeio |
| `models/source/aurea-construction-pbr.blend` | Fonte editável do edifício |
| `docs/qa/realtime-3d-20261216/` | Capturas, registros de QA e hashes dos modelos |

Os modelos somam aproximadamente 42,2 MB antes da transferência/compressão HTTP. O GLB do prédio tem 12.891.528 bytes. O `.blend` é fonte de edição, não deve ser copiado para a hospedagem pública. Os seis arquivos GLB são autossuficientes em texturas; o HDR de iluminação continua em `public/assets/ph/hdri/venice_sunset.hdr`.

## Origem dos materiais

Geometria de construção, materiais e texturas foram preparados localmente em Blender a partir da reconstrução visual da Áurea. O ambiente HDR e os materiais/objetos Poly Haven são referências CC0 já presentes no projeto. Os posters de segurança são ilustrações da rodada de imagens/vídeos autorizada para a Áurea, sem representação de imóvel construído. Esta conversão para GLB não utilizou novos créditos Runway/Higgsfield.

O repositório preserva a base original de Pedro. Não foram incluídos credenciais, dados de clientes, arquivos administrativos da Katoya, chaves de publicação ou configurações de acesso do Site privado. As milhares de imagens de sequências antigas não são dependência do passeio atual e não foram duplicadas nesta entrega.

## Evidências e limites

- Sete testes passaram: etapas, reversão da construção, visibilidade e continuidade dos capítulos. Parte dos testes de linha do tempo preserva a cobertura da implementação anterior.
- A fonte funcional foi conferida em viewports de 375 × 812 e 1280 × 800: seis modelos carregados, sem erro de execução, imagem quebrada ou excesso horizontal observado.
- Giro, zoom, troca de camadas, entrada em exploração durante a transição, retorno por etapas, reprodução da construção e movimento reduzido foram verificados.
- O ajuste final segura a rolagem ao entrar em exploração para evitar sair dela durante um salto suave entre capítulos.
- A conferência móvel foi em viewport de navegador, não em aparelho físico. Não há afirmação de FPS medido ou de equivalência com os benchmarks da versão anterior.
- Os testes e a apresentação não validam BIM, importação Revit/IFC, quantitativos, estrutura executiva ou conformidade arquitetônica.

## Pendências que precisam ficar visíveis na revisão

O acabamento em tempo real ainda não equivale integralmente ao fotorrealismo dos renders estáticos. O entorno é ilustrativo. A planta legada em `src/data/layout.js` e a reconstrução GLB ainda não derivam de uma única geometria: por exemplo, a planta usa laje 23 × 18 m, enquanto a torre reconstruída usa corpo principal de 18 × 16 m. Essa divergência precisa ser conciliada antes de apresentar a experiência como um projeto arquitetônico coerente.

O tour ativo cobre os ambientes sociais; os quartos indicados na planta ainda não estão modelados e conectados ao percurso atual. O detalhamento para a próxima revisão está em [PRÓXIMOS PASSOS](AUREA-PROXIMOS-PASSOS.md). Não interpretar as sugestões como entregas já implementadas.

O formulário permanece demonstrativo: não envia contatos, não cria cobrança e não confirma reunião. Não publicar o exemplo como obra real ou empreendimento disponível para venda.
