# Vídeos no Runway para o site ÁUREA

Godoi, o site ÁUREA (edifício residencial fictício nos Jardins, São Paulo) roda em 3D em tempo real e já está pronto para trocar alguns trechos por **vídeos fotorrealistas controlados pelo scroll**. Precisamos de 4 clipes gerados no Runway.

## Como fazer

1. Use **imagem → vídeo** (Gen-4 ou superior), partindo das imagens do próprio site em `public/renders/` (`fachada.webp`, `lobby.webp`, `living.webp`, `cozinha.webp`). Assim o prédio fica igual ao do site.
2. Gere cada clipe em **16:9 (1920×1080)** e, se der, uma versão **9:16 (1080×1920)** para celular.
3. **Um único movimento de câmera, lento e constante, sem cortes**, sem pessoas, carros ou textos na imagem. O scroll vai avançar e voltar o vídeo quadro a quadro, então qualquer corte, tremida ou mudança brusca aparece.
4. Duração: 5 s ou 10 s cada. O primeiro e o último quadro devem ser "limpos" (sem desfoque de movimento forte).
5. Mande os MP4 originais na maior qualidade. Eu converto em quadros WebP (`0001.webp…`) e coloco em `public/sequences/<pasta>/`.

## Estilo comum (cole no começo de cada prompt)

> Photorealistic architectural film, luxury residential tower in a leafy São Paulo neighborhood, late golden-hour light, soft long shadows, warm stone and bronze facade with slim vertical fins, floor-to-ceiling glass, deep balconies with plants, calm and silent atmosphere, cinematic 35mm lens, smooth slow steady camera, no people, no cars, no text, no logos.

## Os 4 clipes

**1. `abertura`: terreno ao entardecer (5 s)**
> Slow aerial drone push-in over an empty urban plot between tree-lined streets and mid-rise buildings at sunset, the camera glides forward and slightly down toward the plot, warm haze over the city skyline.

**2. `fachada`: órbita do prédio pronto + descida (10 s)**
> Slow orbit around a 20-story residential tower, camera circles a quarter turn around the building while gently descending from the top floors to the entrance level, stone and bronze facade catching the sunset light, glass reflecting the sky.

**3. `lobby`: entrada e lobby (5 s)**
> Slow dolly forward through a tall glass entrance into a double-height lobby, pale travertine floor, dark wood wall panels, warm indirect lighting, large potted plants, a panoramic glass elevator at the back.

**4. `apto`: hall → living → cozinha → varanda (10 s)**
> Continuous slow walkthrough of a 400 m² apartment on a high floor: from the private elevator hall into a wide living room with modern sofa and armchair, past an open kitchen with white marble island, ending at the balcony overlooking the city at sunset, wood floors, white plaster walls, large windows.

## Entrega

Nomeie como `abertura-16x9.mp4`, `abertura-9x16.mp4`, `fachada-16x9.mp4` etc. Se algum clipe sair com o prédio diferente do site, prefira refazer a partir da imagem de `public/renders/` em vez de usar só o texto.
