# Áurea — construção 3D em tempo real

`aurea-construction-pbr.glb` contém geometria tridimensional completa. Não contém plano de vídeo, imagem de fachada aplicada ao prédio, cenário fotográfico de fundo ou iluminação congelada. As texturas guardam cor, normal de superfície, rugosidade, metal e oclusão local. O navegador fornece iluminação, sombras e reflexos de ambiente.

## Integração

- Carregar o GLB com GLTFLoader. Raiz `AUREA_CONSTRUCTION`, escala 1, metros, Y para cima; fachada principal para +Z.
- `updateAureaProgress(root, p)` em `update-progress.js` recebe progresso de 0 a 1. Chamar antes do filtro de visualização estrutural/arquitetônica; a função restaura a visibilidade própria de cada nó em todas as chamadas.
- No passeio existente, `p = clamp((tourProgress - 0.26) / 0.20, 0, 1)` durante o capítulo de construção. Fora desse capítulo, usar 1 para mostrar o prédio concluído; não reiniciar invisivelmente a torre durante a órbita.
- O térreo tem 6,8 m. São 20 andares de 3,3 m, início em Y=6,8; cobertura em Y=72,8. Pegada principal 18×16 m, varandas avançam na frente. Lote aberto para a fundação: X de −17 a +17, Z de −15 a +15. Terreno vizinho deve respeitar esse vão para que a fundação não fique enterrada por um plano opaco.
- Camera do render de referência em Three: `(94, 63, 155)`, alvo `(0, 35, 0)`. É uma referência de enquadramento, não uma câmera embutida no GLB; permitir órbita/paralaxe reais. Para vista externa, usar near de aproximadamente 1 m e far ajustado ao entorno; o near de interiores deve ser configurado separadamente.
- Categorias em `node.userData`: `tower`, `base`, `roof`, `pit`, `foundation`, `groundslab`, `backfill`, `finalpaving`, `site`, `crane`, `crane_mast`, `crane_jib`, `crane_trolley`, `crane_cable`, `crane_hook`, `crane_load`, `active_deck`, `working`, `workingperson`.
- Os pisos têm `level` 0–19 e `phase`: `slab`, `columns`, `beams`, `finish`, `glass`, `greenery`. Térreo/cobertura têm `phase`: `structure`, `finish`, `glass` quando existe, `greenery`. Mastro tem `segment` 0–28.

## Aparência e desempenho

Usar ambiente HDR/PMREM, luz solar lateral e sombras com frustum ajustado ao edifício. Aplicar tone mapping ACES e saída sRGB. Não substituir os materiais PBR por unlit. A oclusão do GLB é de curto alcance e não substitui sombras de contato do renderer. Texturas de cor/emissão usam sRGB; normal/ORM são dados lineares. GLTFLoader já configura isso.

Os vinte pisos compartilham seis meshes; os segmentos do guindaste também compartilham a mesma malha. Não clonar geometria ou material durante cada atualização. O inventário com contagens e canais está em `verification.json`. O total de todos os estágios simultaneamente excede o total efetivamente visível.

Correção após conferência no navegador: a pele lateral e as sete linhas sobrepostas foram substituídas por dez painéis sólidos em cada andar, com juntas abertas de 12 mm. Isso elimina a camada de linhas a apenas 3,5 mm da superfície, que apresentava interferência de profundidade na câmera distante. As janelas laterais existentes ficam do lado esquerdo; o lado direito preserva o núcleo mineral da composição original. Detalhes em `lateral-correction.json`.

O vidro mantém transmissão física e IOR. Reflexos precisam de um ambiente; sem ele o vidro parecerá escuro. Em aparelhos mais modestos, uma opção de desempenho pode usar transparência convencional em vez de transmissão física, mas deve ser validada visualmente. Não remover janelas ou simplificar a torre para um cubo. Vegetação e acabamentos só aparecem no estágio definido.

## Etapas

0–0,18: escavação, fundações e laje do térreo. 0,18–0,80: 20 pavimentos, cada um por laje, pilares e vigas. Os acabamentos começam atrasados em relação à estrutura e chegam ao último pavimento em 0,95. Cobertura, paisagismo e piso final são liberados no fim. O canteiro permanece até 0,96 e o guindaste até 0,97. Nenhum piso é achatado ou esticado; a mudança de estágio libera peças rígidas completas. Movimento contínuo só no guindaste e plataforma ativa.

## Fontes e limites

Fonte física: `work/aurea-timelapse-20261216/render/output/aurea-construction-source.blend`, preservada. O novo `aurea-construction-pbr.blend` contém a versão otimizada e os mapas incorporados. Scripts de preparação, bake e verificação acompanham o ativo. Materiais procedurais e geometria são os produzidos localmente para a Áurea. O HDR de iluminação das provas é Venice Sunset, Poly Haven, CC0, já existente no projeto. Ele não é incorporado ao GLB.

É uma visualização arquitetônica ilustrativa; não é levantamento de um edifício construído, projeto executivo ou arquivo BIM validado. Não houve uso de créditos Runway/Higgsfield nem nova geração de imagem. O fundo fotográfico da sequência anterior não faz parte deste ativo. Este arquivo documenta a preparação do ativo. A integração no site está descrita em docs/AUREA-3D-HANDOFF.md.
