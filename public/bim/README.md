# Arquivos BIM e renders: o que enviar e onde colocar

O site hoje usa um modelo procedural (gerado por código a partir de `src/data/layout.js`). Para chegar ao nível fotorrealista do vídeo de referência, ele está preparado para receber:

## 1. Modelo do Revit (geometria real)
- **`aurea.rvt`** (opcional, só para nós) e a exportação **`aurea.ifc`** (IFC4, com disciplinas separadas por *workset* ou arquivo: ARQ, EST, HID, ELE, CLIM).
- A partir do IFC (ou do Revit via Datasmith/Blender), gerar **`/public/bim/aurea-*.glb`**, um por disciplina e por pavimento-tipo:
  - `aurea-estrutura.glb`, `aurea-arquitetura.glb`, `aurea-hidraulica.glb`, `aurea-eletrica.glb`, `aurea-climatizacao.glb`
  - comprimidos com **Draco** ou **Meshopt** e texturas **KTX2** (`gltf-transform optimize --compress meshopt --texture-compress ktx2`)
  - cada elemento com o atributo `userData.ifcType` e `userData.pavimento` (vira a ordem de construção no shader)
- Alvo de tamanho: até 8 MB somados para a torre, 3 MB por interior.

## 2. Sequências pré-renderizadas (opção C, cenas cinematográficas)
Renderizadas em Blender (Cycles), Unreal, D5 ou Lumion, câmera exportada deste projeto (`scripts/` pode gerar as trajetórias).

| Pasta | Trecho | Quadros | Desktop | Celular |
|---|---|---|---|---|
| `/public/sequences/abertura/` | terreno ao entardecer | 120 | 1920×1080 | 1080×1920 |
| `/public/sequences/fachada/` | órbita do prédio pronto + descida | 240 | 1920×1080 | 1080×1920 |
| `/public/sequences/lobby/` | entrada e lobby | 180 | 1920×1080 | 1080×1920 |
| `/public/sequences/apto/` | hall → living → cozinha → varanda | 300 | 1920×1080 | 1080×1920 |

Formato: **WebP ou AVIF, qualidade ~78**, numerados `0001.webp...`, com um `manifest.json` igual ao de `public/sequences/apto/manifest.json`. A construção e as disciplinas BIM continuam em tempo real (são interativas e leves).

## 3. Renders estáticos da galeria
`/public/renders/`: `fachada.webp`, `living.webp`, `estrutura.webp`, `cozinha.webp`, `garagem.webp`, `lobby.webp` e `og.webp` (1200×630). Hoje são capturas do próprio modelo 3D.

## 4. Dados oficiais
Nome da empresa, números, endereço, telefone/e-mail e textos: substituir em `index.html` e `src/data/layout.js` (áreas e planta).
