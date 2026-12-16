# Decisão técnica e testes

## O vídeo de referência (SOLCO, @gomore.studio)

Analisado em folhas de contato (2 quadros/s, 22,6 s, gravação de tela em 478×850). Sequência observada: marca monumental "SOLCO" sobre o terreno ao pôr do sol, letras que se afastam; "FROM NOTHING, *a form*" com a torre surgindo entre prédios; "A SEAM *of stone*" com aproximação da fachada; "A ROOM *outdoors*" entrando pela varanda; "THE CITY, *in silence*" no interior; "SEE IT *in person*"; depois o editorial (texto em branco sobre grafite, números, faixa "ICES · BRONZE", galeria clara "THREE GESTURES", "THE SEAM", "THE LOGGIA", "THE THRESHOLD"), plantas ("EVERY PLAN BEGINS *with the loggia*", Loggia / Corner / Penthouse), materiais ("DARK WOOD, PALE STONE"), localização ("ABOVE THE CITY, *within it*"), "BOOK A *private viewing*" e o fechamento com "SOLCO" gigante.

As imagens do SOLCO são fotorrealistas e contínuas, o que indica **quadros pré-renderizados (ou gerados por IA) controlados pelo scroll**, não 3D em tempo real. Não encontramos código público nem estudo de caso do projeto; a página do Webflow com esse nome é outro site (blog antigo). A conclusão sobre a técnica é inferência a partir do vídeo.

Referências de fluidez (Lando Norris, Montfort): rolagem com Lenis/GSAP, um laço único, WebGL com cenas leves e pré-carregadas, nada pesado acontecendo no meio da rolagem.

## Opções avaliadas

| | A. WebGL em tempo real | B. Sequência de imagens | C. Híbrida |
|---|---|---|---|
| Realismo | médio (procedural) → alto com GLB + texturas | máximo (render offline) | máximo nas cenas cinematográficas |
| Interatividade BIM (disciplinas, corte, clash) | total | nenhuma | total |
| Download | ~0,6 MB de código, modelo gerado no aparelho | ~80 KB/quadro: a jornada inteira em 1080p seria ~2.400 quadros ≈ 190 MB | 3–6 MB de modelo + sequências só nos trechos fotorrealistas |
| Fluidez | depende da GPU | estável, depende de rede e memória | estável |
| Inversão de direção | instantânea | instantânea se o quadro está no cache | instantânea |

Vídeo com `currentTime` foi descartado: o decodificador só busca bem em keyframes, voltar exige decodificar o GOP inteiro e trava em scroll reverso.

**Escolha: C.** Construção, garagem em corte e disciplinas ficam em WebGL (são o produto BIM, interativos e leves). Fachada pronta, lobby e apartamento podem trocar para sequências fotorrealistas quando houver renders, sem mudar a navegação: o motor (`src/seq/frame-sequence.js`) já está pronto e testado. Até lá, tudo roda em tempo real.

## O que foi feito para a fluidez

1. **Um único `requestAnimationFrame`** (`src/core/loop.js`), ordem fixa: Lenis → estado → DOM → WebGL.
2. **Uma única suavização**: o Lenis (amortecimento por tempo). Câmera e cena leem o scroll direto, sem segundo lerp.
3. **Tudo é função pura do scroll**: parar, voltar, inverter e pular dão sempre o mesmo quadro.
4. **Construção na GPU**: revelação por vértice (janelas por elemento e canal). ~30 draw calls para o prédio inteiro, CPU por quadro ≈ 1 ms.
5. **Zero compilação de shader durante a rolagem**: aquecimento na própria tela atrás do carregador; contagem de luzes fixa (3 luzes reposicionadas; mudar a contagem recompilava 32 programas, medido e corrigido).
6. **Sombras sob demanda** (`shadowMap.autoUpdate = false`), só quando o modelo muda.
7. **Desenha só quando algo muda**; canvas desligado fora da experiência.
8. **Resolução adaptativa** com teto de pixels (4K renderiza em ~1440p) e queda automática de densidade se o quadro passar de ~21 ms.
9. **Qualidade por aparelho**: celular/máquinas fracas usam cidade menor, sem sombras, sem MSAA.
10. **Movimento reduzido**: sem suavização e sem animações de texto.
11. **Texto sem leitura de layout no quadro**: só variáveis CSS e `transform/opacity`, escritas apenas quando o valor muda.

## Resultados medidos (nesta máquina de nuvem)

Ambiente: Chrome 158 headless com **SwiftShader** (GPU emulada em CPU). Mede bem o custo de CPU e as travadas de JavaScript; **não mede a GPU real**. O teste com placa de vídeo roda com `npm run perf` no PC (abre o Chrome instalado em Full HD, 2K, 4K, notebook 150% e celular).

| Medida | Resultado |
|---|---|
| Carregamento até o 1º quadro (gerar modelo + texturas + aquecer shaders) | 1,5–2,0 s |
| JS por quadro (Lenis + cena + textos) | média 0,7–1,0 ms · p95 1,3–1,4 ms |
| Estilo + layout por quadro | ~0,23 ms cada |
| Shaders compilados durante a rolagem completa | **0** (22 antes, 22 depois) |
| Memória JS | 10–18 MB |
| Draw calls / triângulos | 27–42 / ~62–68 mil |
| Pacote | 642 KB JS (168 KB gzip) + fontes |
| Opção B: 120 quadros 1280×720 WebP (5,3 MB) | **60 fps, 0 quadros > 33 ms**, 1º quadro em 95 ms, cache limitado a 360 MB (160 MB no celular), 3 faltas em saltos cobertas pelo quadro vizinho |

O FPS do WebGL na nuvem (26–66 fps) reflete a GPU emulada e não é comparável a uma placa real.
