# ÁUREA: vídeos no Runway para o site

Godoi, este é o site modelo ÁUREA (edifício fictício de alto padrão da "Prumo Arquitetura & BIM"). Ele já funciona em 3D e rolagem fluida. O que falta é o visual de **filme**: queremos trocar 5 trechos por vídeos gerados no Runway. O site converte cada vídeo em quadros e toca conforme a rolagem (para frente e para trás), então **cada clipe precisa ser um movimento de câmera contínuo, sem cortes**.

- Código: github.com/ferreira2907/katoya-aurea-bim (privado; peça acesso ao Pedro).
- Imagens de referência: pasta `docs/runway-referencias/` ao lado deste arquivo (são prints do próprio site). Use a indicada em cada cena como **imagem inicial (image-to-video)**, para o vídeo bater com o prédio do site.

## Regras para todos os clipes

- Formato: **16:9, 1920×1080** (se der, gere também uma versão **9:16** para celular).
- Duração: **10 s** (5 s serve se os créditos estiverem curtos).
- **Um único plano**, câmera lenta e constante, sem cortes, sem zoom brusco, sem tremida.
- **Sem pessoas, sem texto, sem logotipos, sem marcas d'água.**
- Luz: fim de tarde dourado (golden hour), céu limpo com leve névoa quente.
- Estilo: visualização arquitetônica fotorrealista de alto padrão (nível de render de incorporadora), tons de concreto aparente, madeira freijó, travertino bege, vidro escuro e bronze.
- Entregar em MP4 com a maior qualidade disponível. Não precisa de áudio.

Cole o texto em inglês do bloco "Prompt" (o modelo entende melhor em inglês).

---

## Cena 0: Abertura (terreno ao entardecer, 5 s)
Imagem inicial: nenhuma

**Prompt:**
```
Slow aerial drone push-in over an empty urban plot between tree-lined streets and mid-rise buildings in a leafy São Paulo neighborhood at sunset, the camera glides forward and slightly down toward the plot, warm haze over the city skyline. Photorealistic, cinematic 35mm, single continuous shot, no cuts. No people, no cars, no text, no logos.
```

## Cena 1: Fachada (órbita do prédio pronto)
Imagem inicial: `docs/runway-referencias/fachada-16x9.jpg`

**Prompt:**
```
Photorealistic architectural visualization of a slender 20-story luxury residential tower in São Paulo, exposed fair-faced concrete frame, vertical freijó wood brises, full-height dark glass, offset balconies with hanging gardens on every floor, a glass panoramic elevator shaft on the east side. Golden hour, warm low sun, soft haze over the surrounding city skyline. Slow, smooth cinematic drone orbit around the tower from street level rising to two thirds of its height, constant speed, single continuous shot, no cuts. High-end real estate film, sharp details on concrete texture and glass reflections, gentle lens flare. No people, no text, no logos.
```

## Cena 2: Entrada e lobby
Imagem inicial: `docs/runway-referencias/lobby-16x9.jpg`

**Prompt:**
```
Photorealistic luxury residential lobby, double-height space with a monumental beige travertine wall, warm wood-paneled core, polished stone floor, bronze details, a sculptural tree in a stone planter, soft indirect cove lighting, late afternoon sun entering through tall glass doors. Slow steady dolly forward from the entrance doors toward the glass elevator with bronze frame, single continuous shot, no cuts, eye-level camera. Quiet, calm, high-end architectural film. No people, no text, no logos.
```

## Cena 3: Elevador panorâmico subindo
Imagem inicial: nenhuma (ou `docs/runway-referencias/fachada-16x9.jpg`)

**Prompt:**
```
View from inside a private glass panoramic elevator rising smoothly along the facade of a luxury tower in São Paulo at golden hour. The city skyline slowly drops below as the camera ascends, warm haze, sun near the horizon, reflections on the glass and a thin bronze frame at the edges of the frame. Constant upward motion, single continuous shot, no cuts, stable camera. Photorealistic, cinematic. No people, no text, no logos.
```

## Cena 4: Apartamento (hall → living → jantar → varanda)
Imagens iniciais: `docs/runway-referencias/living-16x9.jpg` e, num segundo clipe, `docs/runway-referencias/cozinha-16x9.jpg`

**Prompt (living):**
```
Photorealistic interior of a 400 m² luxury apartment on the 18th floor, open plan living and dining room, wide-plank light oak floor, freijó wood wall with built-in shelves, linen L-shaped sofa, leather mid-century armchairs, round travertine coffee table, solid wood dining table with eight chairs and bronze pendant lamps, floor-to-ceiling glass opening to a balcony with a city view at golden hour. Slow smooth gimbal walk-through from the entrance hall across the living room toward the balcony, single continuous shot, no cuts, eye-level. Warm natural light mixed with soft indirect ceiling light. High-end architectural film. No people, no text, no logos.
```

**Prompt (cozinha e varanda):**
```
Photorealistic luxury open kitchen with a waterfall white marble island, three bar stools, tall dark wood cabinets, linear black range hood, then the camera continues through sliding glass doors onto a gourmet balcony with a travertine barbecue counter, planters with lush greenery and a panoramic view of São Paulo at golden hour. Slow continuous gimbal move, single shot, no cuts, eye-level. Cinematic, warm, high-end real estate film. No people, no text, no logos.
```

---

## Como mandar de volta

Mande os MP4 (e as versões 9:16, se gerou) para o Pedro, com estes nomes: `abertura-16x9.mp4`, `fachada-16x9.mp4`, `lobby-16x9.mp4`, `elevador-16x9.mp4`, `apto-living-16x9.mp4`, `apto-cozinha-16x9.mp4` (e `-9x16` para celular). Do nosso lado, a gente converte em sequência de quadros WebP e encaixa no site nos trechos certos. Se algum clipe ficar com corte, tremida ou o prédio "mudando de forma" no meio, vale gerar de novo: no site isso aparece quando a pessoa rola para trás.

**Ordem de prioridade se os créditos forem poucos:** Cena 1 (fachada), Cena 4 (living), Cena 2 (lobby), Cena 0 (abertura), Cena 3 (elevador).
