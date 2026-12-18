# Bairro em volta do Áurea

Modelos gerados na Higgsfield em 18/12/2026 (Hyper3D Rodin Gen-2.5 Fast, texto para 3D, PBR, 20 mil triângulos), 3 créditos cada:

| Arquivo | Job | Uso |
|---|---|---|
| `building-lite.glb` | 540eb69e-9111-4634-baa4-a54e57a38efd | prédio vizinho de 8 andares (concreto, brises de madeira, varandas) |
| `tree-lite.glb` | 2e8eef7a-17d1-489b-b303-52ee91a56396 | árvore de rua (tipuana) |
| `furniture-lite.glb` | af1240ac-b69e-499f-81de-a25ef630d92e | poste, banco e floreira sobre piso de granito |

Redução para a web com `@gltf-transform/cli` 4: `resize` 1024 px, `simplify` (prédio 15,5 mil, árvore 11 mil, mobiliário 7,9 mil triângulos) e texturas WebP.
Distribuição em `src/journey/neighborhood.js`: cada modelo é um InstancedMesh (uma chamada de desenho por tipo), sem sombras, porque fica fora do alcance do sol da torre.
