# ÁUREA · experiência imersiva BIM

Site modelo do portfólio Katoya: um escritório fictício de arquitetura, engenharia BIM e Revit (**Prumo**) apresenta o **ÁUREA**, um edifício residencial fictício nos Jardins (SP): 20 andares, um apartamento de 400 m² por andar, 4 suítes, elevador privativo e 2 subsolos com 80 vagas.

O scroll controla o tempo: o visitante vê o terreno, o desenho técnico, a escavação e a garagem em corte, o prédio subindo andar por andar com as disciplinas BIM e a transição para o real. Depois entra no lobby, sobe no elevador panorâmico até o 18º andar e percorre o mesmo apartamento que viu ser construído. Por fim vem o conteúdo institucional.

Todos os dados são **demonstrativos** (empresa, números, endereço, contato).

## Rodar

```bash
npm install
npm run dev        # http://localhost:4180
npm run build && npm run preview   # versão de produção em http://localhost:4180
```

Parâmetros de URL:

| URL | Efeito |
|---|---|
| `?perf` | painel ao vivo: fps, p95, quadros > 33/50 ms, CPU por quadro, memória, draw calls |
| `?bench` | roteiro automático (ida lenta, inversões, volta rápida, saltos) e relatório em `window.__bench` / console |
| `?q=low` / `?q=high` / `?q=ultra` | força a qualidade (o padrão é detectado pelo aparelho) |
| `?capture` | esconde textos e menu (para gerar renders) |
| `/seq-lab.html?seq=apto` | laboratório da opção B: sequência de imagens controlada pelo scroll |

## Arquitetura técnica (resumo)

Escolha: **C, híbrida**, começando por **A (WebGL em tempo real)** porque o produto é o modelo BIM. Detalhes e números em `docs/DECISAO-TECNICA.md`.

- **Um modelo, uma fonte**: `src/data/layout.js` define planta, eixos, pilares, paredes, varanda e elevador. O 3D, a planta interativa (SVG) e os textos leem dali.
- **Construção na GPU**: cada elemento (pilar, viga, laje, vidro, brise) é uma caixa fundida numa malha por material. Cada vértice leva a janela de revelação do elemento e o "canal" (planta, escavação, estrutura, acabamento...). O shader decide o que aparece. O prédio inteiro custa ~30 draw calls e zero trabalho de CPU durante a construção.
- **Fluidez**: um único `requestAnimationFrame` (`src/core/loop.js`); o Lenis é a única suavização (por tempo, `autoRaf: false`); câmera e cena são função pura do scroll (parar, voltar e inverter dão sempre o mesmo quadro); nada é criado ou destruído durante a rolagem; todos os shaders e texturas vão para a GPU no carregamento (0 compilações durante a rolagem, medido); número de luzes fixo; sombras só recalculam quando o modelo muda; desenho só quando algo muda; resolução adaptativa com teto de pixels (4K renderiza em ~1440p).
- **Sequências de imagens prontas**: `src/seq/frame-sequence.js` carrega por prioridade perto da posição atual, decodifica com `createImageBitmap`, tem cache LRU com limite de memória, nunca mostra tela preta e tem variantes desktop/celular. É a porta de entrada para renders profissionais.

## Pastas

```
src/data/layout.js        planta e dados do edifício (fonte única)
src/world/                modelo 3D: builder (shader BIM), edifício, interiores, cidade, câmera
src/core/                 laço central, linha do tempo, medição de desempenho
src/ui/                   textos sobre a cena, institucional, planta, mapa, cursor
src/seq/                  motor de sequência de imagens (opção B/C) + laboratório
public/renders/           imagens da galeria (geradas do próprio modelo)
public/sequences/         sequências pré-renderizadas (manifest.json + quadros)
public/bim/               onde entram IFC/GLB do Revit (ver public/bim/README.md)
scripts/                  capturas, benchmark e fotos de teste
docs/                     decisão técnica, testes e o que falta para o fotorrealismo
```
