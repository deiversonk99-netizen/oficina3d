# Oficina 3D — protótipo

Sistema de gestão para oficinas com inspeção do veículo em 3D: gire o carro, clique numa peça,
confirme o nome dela, registre a avaria (tipo e gravidade) e veja a peça sinalizada no modelo.

Por enquanto roda **todo no navegador, sem banco de dados**. Os dados de exemplo e o que você
cadastrar ficam no `localStorage` do navegador.

## Como rodar

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install
npm run dev
```

Abra http://localhost:5173 no navegador. Não precisa de Blender nem de placa de vídeo dedicada.

Para gerar a versão de produção: `npm run build` (sai em `dist/`) e `npm run preview` para testar.

## Telas

| Tela | O que faz |
|---|---|
| Visão geral | Faturamento do mês, gráfico mensal, pátio agora, últimas inspeções |
| Veículos | Cards com placa, modelo, cor, km, dono e botão **Inspeção 3D**; cadastro de veículo e cliente |
| Inspeção 3D | Carro na cor do cliente; passar o mouse acende a peça, clicar abre o painel de avaria com peça, nome, tipo, gravidade, serviços sugeridos, descrição e fotos (enviar ou capturar a vista 3D). Peças com avaria ficam amarelas, laranjas ou vermelhas. **Gerar orçamento** captura 6 vistas do 3D |
| Serviços e peças | Catálogo da oficina por categoria, cada item ligado às peças do 3D |
| Orçamentos | Lista com status, orçamento com vistas do 3D, itens editáveis, **Baixar PDF** (imprimir/salvar PDF), **Marcar como enviado** |
| Página do cliente | `/aprovacao/:id`, feita para celular: 3D, o que foi encontrado, Aprovar/Recusar |
| Mapeador de peças | Diz ao sistema qual peça é cada objeto do arquivo GLB, sem Blender. Mostra a segmentação por cor |
| Configurações | Restaurar dados de exemplo, licenças dos modelos |

## Modelos 3D dos carros

Os carros populares de VW (Gol, Polo, Virtus, T-Cross, Saveiro), Renault (Kwid, Sandero, Logan, Duster, Oroch)
e Ford (Ka, Ka Sedan, EcoSport, Ranger) são **gerados no próprio navegador** (`src/viewer/procedural.ts`) a partir
da carroceria (hatch, sedã, SUV, picape cabine simples ou dupla) e das medidas aproximadas de cada carro
(comprimento, largura, altura e entre-eixos). Cada peça já nasce separada e com o ID da taxonomia.

São formas genéricas: não copiam o desenho nem usam logotipos das montadoras, e o nome do carro aparece só como texto.
Também há quatro genéricos (hatch, sedã, SUV, picape) para outras marcas. Ao cadastrar um veículo, o modelo 3D é
escolhido sozinho quando a marca e o modelo batem com um da lista. O carro-conceito em GLB continua como modelo de teste.

## Como funciona o 3D

- `public/models/*.glb`: modelos-base por carroceria (glTF binário, comprimido com meshopt).
- `src/parts/taxonomy.ts`: dicionário de peças (IDs como `porta_dianteira_esq`). O mesmo ID liga o 3D, o catálogo e o orçamento.
- `src/viewer/models.ts`: registro dos modelos e o mapa *objeto do arquivo → peça*. Cada objeto pode ser:
  uma peça, `lado:farol` (divide em esquerdo/direito), `auto` (divide por região: para-choque, capô, para-lama, teto...)
  ou `ignorar` (interior, motor).
- `src/viewer/segment.ts`: divisão automática de malhas grandes por região, triângulo a triângulo.
- `src/viewer/CarViewer.ts`: three.js puro (OrbitControls, raycasting, destaque por material, marcadores, captura de vistas).
- Ajustes feitos no Mapeador ficam salvos por modelo e valem para todas as inspeções.

### Adicionar outro modelo (sedã, SUV, picape)

1. Use um GLB com as peças como objetos separados e **licença que permita uso comercial**.
2. Comprima: `npx @gltf-transform/cli optimize entrada.glb public/models/sedan.glb --compress meshopt --texture-compress webp --texture-size 1024 --join false --flatten false --instance false`
   (`--join false --flatten false` mantém os objetos separados).
3. Adicione uma entrada em `MODELOS` (`src/viewer/models.ts`) com `frente`, crédito e licença.
4. Abra o **Mapeador de peças**, clique em cada objeto e escolha a peça. Salve.

## Dados e Supabase

As telas só usam a interface `Repository` (`src/data/repository.ts`). Hoje a implementação é
`LocalRepository` (localStorage). Para o Supabase, crie `SupabaseRepository` com os mesmos métodos
e troque a linha em `src/data/index.ts`. Os tipos em `src/data/types.ts` viram as tabelas
(clientes, veiculos, inspecoes, avarias, itens_catalogo, orcamentos, itens_orcamento). Fotos e vistas
vão para o Supabase Storage.

Limite atual: o navegador guarda cerca de 5 MB; as fotos são reduzidas para ~1000 px.

## Publicar na Vercel

O projeto é Vite + React. Na Vercel: importar o repositório do GitHub, framework **Vite**,
build `npm run build`, saída `dist`. O `vercel.json` já redireciona as rotas para o `index.html`.

## Créditos

Modelo 3D "Car Concept" (Khronos Group, a partir de modelo em domínio público de "Unity Fan"),
licença CC BY 4.0. Detalhes em `public/models/LICENSE.md`.
