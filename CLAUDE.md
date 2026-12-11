# CLAUDE.md — Portfólio Interativo "Quarto Pixel Art"

> Este arquivo é o contrato entre planejamento e implementação. Leia inteiro antes de escrever código. Em caso de dúvida, pergunte antes de decidir.

## 1. Visão geral

Portfólio de design do Eduardo, apresentado como **uma cena em pixel art vista por uma webcam**: um quarto/estúdio com o designer sentado de costas na mesa, dois monitores, estantes, quadros e um mural.

Os objetos da cena são **clicáveis** e representam peças reais do portfólio:

- Quadro da direita → peças gráficas (cartazes, tipografia, ilustrações), trocadas com setas
- Televisão na parede (no lugar dos quadros da esquerda) → um vídeo do YouTube passando sem som
- Livros na estante → projetos editoriais, brand books, cases com várias páginas
- Guarda-roupa (estante baixa da esquerda) → roupas criadas pelo Eduardo, penduradas em cabides
- Monitor esquerdo → projetos principais (identidade visual, UI, carrosséis)
- Monitor direito → sites que o Eduardo desenhou e desenvolveu, num navegador com uma aba por site
- Mural de cortiça → artes impressas e adesivos
- Papéis presos na lateral da mesa → rascunhos (processo)
- Braço do personagem (o próprio Eduardo) → tatuagem do braço fechado, desenho montado por ele
- O personagem (o Eduardo) → "Sobre mim" com o contato
- Caderno de RECADOS no assento da poltrona → recados dos visitantes sobre o portfólio e os trabalhos (chegam por e-mail; só aparecem os que o Eduardo publicar)
- Janela, tablet → extras (fase posterior)

Ao clicar, abre um **visualizador** (modal) com a peça em alta resolução, com zoom, título, descrição e galeria quando houver várias páginas.

**Imagem-base da cena:** a versão com quadros, telas e mural **vazios** (original em `art-source/room-empty.png`, 4128×2304). É servida como WebP q90 em três larguras (`public/scene/room-{1376,2752,4128}.webp`, via `srcset`). As peças são desenhadas por cima **pelo código** (ver 5.4). `art-source/room-filled.png` é só referência visual.

## 2. Stack e convenções

- **Next.js (App Router)**, **TypeScript strict**, **Tailwind CSS**, **Framer Motion**
- Sem backend na Fase 1: conteúdo em arquivo TypeScript tipado (`src/data/pieces.ts`). Os **recados** do caderno também não usam banco (pedido do Eduardo, 2026-12-10): chegam por **e-mail** (do Gmail do Eduardo para ele mesmo, com `nodemailer`, na rota `src/app/api/recados/route.ts`) e os publicados ficam em `src/data/recados.ts`.
- Deploy: Vercel.
- Identificadores de código em **inglês**; textos de interface e conteúdo em **pt-BR**, com campos prontos para i18n (`{ "pt": "...", "en": "..." }`).
- Componentes funcionais, sem `any`, sem `// @ts-ignore`. Props tipadas.
- Antes de adicionar qualquer dependência nova, **pergunte**. Dependências: `motion` (Framer Motion), `nodemailer` (aprovada pelo Eduardo, 2026-12-10, para o e-mail dos recados; só no servidor) e `three` (aprovada pelo Eduardo, para a caneta, a caneca, o copo e a agenda em 3D; fora do pacote principal, baixada com o navegador ocioso). Dev (só scripts, aprovadas pelo Eduardo): `pdf-to-img` e `pdf-lib`, para importar as artes. Zoom e pan do visualizador devem ser feitos à mão (sem biblioteca) na Fase 1.
- Código deve ser pensado para ser **encaixado depois no portfólio principal** (Next.js + Tailwind + Framer Motion): mantenha a cena como um componente autocontido (`<RoomScene />`), sem depender de layout global.

## 3. Estrutura de pastas

```
src/
  app/
    layout.tsx
    page.tsx                  # renderiza <RoomScene />
  components/
    scene/
      RoomScene.tsx           # imagem-base + camada de hotspots + efeitos
      Hotspot.tsx             # área clicável individual
      SlotArt.tsx             # miniatura pixelada da peça dentro do quadro/tela/mural
      ShelfClock.tsx          # hora real no relógio da prateleira
      TypingHands.tsx         # dedos digitando (sprites + teclado reconstruído)
      Ambience.tsx            # luz por hora do dia, luminária, brilho das telas
      SceneDetails.tsx        # fumaça do café, LEDs do gabinete
      zoom/ShelfView.tsx      # lombadas dos livros na estante
      zoom/BoardView.tsx      # itens do mural, clicáveis no zoom
      zoom/ScreenView.tsx     # tela do computador: um projeto por vez, tela cheia
      zoom/DesktopView.tsx    # monitor principal: área de trabalho (pastas, janelas)
      zoom/AboutView.tsx      # personagem: "Sobre mim" + contato (LinkedIn, Instagram, e-mail, WhatsApp)
      zoom/GuestbookView.tsx  # caderno de recados aberto: folhear e escrever
      zoom/WipViews.tsx       # projetos em andamento: página rolando, livro, galeria
      zoom/SitesView.tsx      # monitor direito: navegador com os sites (abas, página rolando) + painel
      zoom/PickerBar.tsx      # setas do quadro e da caneca (troca imagem/estilo)
      zoom/Object3DView.tsx   # caneta, caneca, copo e agenda em 3D (three.js)
      zoom/PhoneView.tsx      # tela do celular: peça mobile rolando
      zoom/AssistantView.tsx  # conversa com a assistente (IA) da caixa de som
      zoom/ForegroundBlur.tsx # cabeça desfocada na frente do monitor direito
      zoom/PapersView.tsx     # rascunhos nos papéis da lateral da mesa, clicáveis no zoom
      zoom/TvView.tsx         # painel da TV no zoom (título, descrição, "Ver no YouTube")
      zoom/WardrobeView.tsx   # roupas do guarda-roupa, clicáveis no zoom
      TvScreen.tsx            # vídeo do YouTube (iframe) na tela da TV
      WebcamOverlay.tsx       # REC, timestamp, vinheta, scanlines
      DebugLayer.tsx          # modo ?debug=1 (ver seção 6)
    viewer/
      PieceViewer.tsx         # modal/lightbox
      ZoomPan.tsx             # zoom e arraste da imagem
      Gallery.tsx             # navegação entre páginas da peça
    ui/
      PieceList.tsx           # lista acessível alternativa (mobile / teclado)
  data/
    pieces.ts                 # catálogo de peças
    hotspots.ts               # posição de cada hotspot na cena
    tv.ts                     # link, título e descrição do vídeo da TV
    sites.ts                  # link de cada site do monitor direito e o que o Eduardo fez
    wardrobe.json             # caixa de cada roupa do guarda-roupa (gerado por make-wardrobe.mjs)
  types/
    index.ts
public/
  scene/room-*.webp           # cena vazia em 3 larguras
  scene/masks/*.png           # máscara (alfa) de cada área onde a peça aparece
  pieces/<slug>/              # imagens de cada peça (full + thumb)
art-source/                   # PNGs originais da cena (não servidos)
```

## 4. Modelo de dados

```ts
// src/types/index.ts
export type LocalizedText = { pt: string; en?: string };

export type PieceImage = {
  src: string;          // /pieces/<slug>/01.webp
  alt: LocalizedText;
  width: number;
  height: number;
};

export type Piece = {
  slug: string;                       // único, kebab-case
  title: LocalizedText;
  description?: LocalizedText;
  category: "poster" | "editorial" | "branding" | "ui" | "social" | "process"
    | "print" | "merch" | "apparel" | "tattoo" | "web" | "other";
  // (2026-12-11) quadros = poster, livros = editorial, mural e adesivos = print,
  // canecas/canetas/copos/agendas = merch, roupas = apparel, tatuagens = tattoo,
  // sites = web, monitor (pastas por empresa) = branding, rascunhos = process
  year?: number;
  tools?: string[];                   // ex.: ["Photoshop", "Illustrator"]
  images: PieceImage[];               // 1 = peça única; várias = galeria
};

export type Hotspot = {
  id: string;
  pieceSlug: string | null;           // null = hotspot decorativo/ainda sem peça
  pieceSet?: string[];                // peça única com irmãs: setas do visualizador trocam entre elas
  label: LocalizedText;               // texto do tooltip
  // Retângulo em PORCENTAGEM da imagem-base (0–100)
  rect: { left: number; top: number; width: number; height: number };
  art?: HotspotArt;                   // onde a peça é desenhada na cena (5.4)
  action?: "lamp";                    // objeto interativo sem peça (5.6)
  collection?: {                      // objeto com várias peças (5.5)
    layout: "shelf" | "board" | "screen";
    title?: LocalizedText;            // nome do grupo (telas)
    pieceSlugs: string[];
    rows?: HotspotRect[];             // só shelf: interior das prateleiras, em %
  };
};

export type HotspotArt = {
  kind: "frame" | "screen" | "board"; // quadro, tela de monitor, mural
  rect: HotspotRect;                  // área visível, em %
  mask: string;                       // PNG com alfa (recorta o que está na frente)
};
```

`PieceImage` também aceita `thumb?: string` (miniatura usada na lista e na cena; cai para `src`).
`Piece` aceita `spine?: { color, textColor?, image?, thickness?, height? }` para a lombada do livro na estante (o import não usa mais `lombada.png`: o Eduardo preferiu as lombadas desenhadas pelo código) e `sticker?: true` (adesivo do mural).
`Piece` aceita `site?: { url }` (site publicado, monitor direito; `images` = a página inteira em blocos).
`Piece` aceita `link?: { url, label }` (botão externo no visualizador; `url: null` = bloqueado, "em breve").
`Piece` aceita `client?: string` (empresa para quem foi feita; aparece como "Cliente" no visualizador). Cliente, ano e ferramentas por grupo ficam em `groupFacts` (`pieces.ts`), como o Eduardo informou em 2026-12-11; `DETAILS` tem prioridade.
Layouts de coleção também: `browser` (monitor direito, sites; uma aba por peça com `site`), `about` (personagem, "Sobre mim"; sem peças nem `art`), `guestbook` (caderno de recados; sem peças nem `art`), `papers` (rascunhos; `art.kind: "papers"` com `art.papers` = cantos de cada papel) e `tv` (`art.kind: "tv"`, só marca a tela para a luz) e `wardrobe` (guarda-roupa; sem `art`).

Regra: **todas as coordenadas são em porcentagem** da imagem-base, nunca em pixels, para escalar com a cena em qualquer tela.

## 5. Comportamento da cena

### 5.1 Renderização
- A cena ocupa a largura disponível mantendo a proporção da imagem (`aspect-[16/9]`), centralizada. Em telas muito largas, limitar altura a `100dvh` e centralizar com fundo escuro.
- Imagem com `image-rendering: pixelated`.
- `globals.css` tem `@source not "../../art-source"`: o Tailwind não varre as artes originais (um arquivo sendo copiado para lá travava o servidor de dev).
- Camada de hotspots posicionada em `absolute inset-0`, com cada hotspot em `left/top/width/height` em `%`.

### 5.2 Hotspots
- Elemento `<button>` real (não `div`), com `aria-label` = título da peça.
- **Hover/foco:** contorno pixelado (borda 2px, cor de destaque), leve brilho (`mix-blend-mode: screen` ou overlay translúcido) e etiqueta pequena com o nome da peça. Sem animações exageradas.
- **Clique/Enter/Espaço:** abre o `PieceViewer` para `pieceSlug`.
- Hotspots com `pieceSlug: null` ficam visíveis apenas no modo debug.
- Cursor `pointer`.

### 5.3 Efeito webcam (`WebcamOverlay`)
- Indicador **REC** vermelho piscando no canto superior esquerdo. No direito, só "ZOOM 2.0×" durante o zoom (o "CAM 01" saiu: não há outra câmera; pedido do Eduardo, 2026-12-11).
- Timestamp no canto inferior (data e hora reais, atualizando por segundo), fonte monoespaçada.
- Vinheta sutil nas bordas e scanlines muito leves (opacidade baixa).
- Parallax discreto com o mouse (máx. ~6px) apenas em desktop. Respeitar `prefers-reduced-motion`: desligar parallax e piscar.
- O overlay **não pode capturar cliques** (`pointer-events: none`).

### 5.4 Peças dentro da cena (`SlotArt`)
- Hotspots com `art` e peça definida desenham a primeira imagem da peça (ou várias, no mural) num `<canvas>` de baixa resolução (1 "pixel" = 6px da arte em 4128), ampliado com `image-rendering: pixelated`.
- `frame`: passe-partout claro + imagem inteira (contain). Com `art.quad` (quadro da direita), a peça **preenche o quadro inteiro** (recorte "cover" na proporção do quadro) e é encaixada nos 4 cantos em perspectiva; máscara da área interna até a moldura por `scripts/measure-frame-fill.mjs` (quadro da direita: `frame-d-fill.png`, medida sobre a camada `tools-frame.png` e alargada 3 px, para não sobrar borda clara entre a arte e a moldura) (cantos de qualquer máscara: `scripts/measure-quad.mjs`). `screen`: fundo escuro, barra de app, imagem contain. `board`: até 6 imagens como papéis presos com alfinete; com adesivos, até 6 papéis (menores, 3 em cima e 3 embaixo) e os adesivos espalhados nos vãos (`stickerLayout` em `board-layout.ts`); com mais de 6 artes, grade de 4 × 3 (até 12, `DENSE`; a 13ª em diante não aparece) e adesivos nos cruzamentos e nas faixas entre as fileiras (`DENSE_STICKER_SLOTS`). `papers`: cada rascunho num papel claro, encaixado nos 4 cantos do papel e escurecido (multiply) para a sombra da mesa.
- A `mask` recorta só a área visível: a cabeça na frente do monitor direito, e o monitor na frente do quadro de baixo.
- `zoomMask` (opcional) é usada com zoom no objeto: no monitor direito (`screen-r-zoom.png`) o projeto é desenhado na tela inteira. Por cima, `foreground` (`screen-r-foreground.png`, gerada por `scripts/measure-foreground.mjs`) redesenha a pessoa **desfocada e semitransparente** (`zoom/ForegroundBlur.tsx`), como uma câmera focando na tela; ao sair do zoom a cabeça volta nítida.
- Hotspot sem peça → a área fica vazia, como na arte.
- `art.rect` e as máscaras foram medidos automaticamente (flood fill sobre `room-empty.png`, comparando com `room-filled.png` para isolar a pessoa). Se a arte mudar, refazer a medição.

### 5.5 Zoom da câmera
- Clicar num objeto dá zoom nele (`fitCamera` em `src/lib/camera.ts`, transform na camada da cena, 0,8 s; instantâneo com reduced-motion).
- **Desempenho do zoom** (pedido do Eduardo, 2026-12-09; antes travava): durante o movimento a camada da câmera tem `will-change: transform` (a placa de vídeo só estica a cena; ao parar, redesenha nítida). As luzes que cobrem a cena inteira (tom do quarto recortando as telas, brilho da luminária, brilho das telas) são **canvas desenhados só quando mudam** (`LightCanvas` em `Ambience.tsx`), não divs com gradiente/máscara/blend mode, que a placa de vídeo redesenhava a cada quadro. O RoomScene só re-renderiza quando a **hora** muda (`useHour`), não a cada segundo. 3D: three.js, um **renderizador único** e os shaders dos 4 objetos são preparados com o navegador ocioso (`preloadObject3D`, 4 s depois de carregar) e reaproveitados em todo zoom; texturas decodificadas fora da thread principal (`ImageBitmapLoader`). Medir com Chrome de verdade (com placa de vídeo) e em build de produção (`next build` + `next start`); o modo dev deixa o React bem mais lento.
- **Peça única** (agenda): zoom + modal da peça (com atraso de 0,5 s para o zoom aparecer). Fechar → volta à cena.
- **Quadro da direita** (`quadro-cidade`, `layout: "frame"`; trocado com o pôster a pedido do Eduardo, 2026-12-04), **caneca** (`layout: "mug"`) e **agenda** (`layout: "cover"`): zoom + barra com setas (`PickerBar`) para trocar imagem/estilo/capa; a escolha fica no objeto ao sair do zoom e é lembrada no navegador (localStorage). Só o quadro troca de imagem.
- **Parede da direita**: o **quadro pequeno foi tirado** e o quadro de cima (o editável) foi **esticado 80 px para baixo**, do topo original até onde ficava o de baixo (pedido do Eduardo: maior e sem a marca do lugar antigo; camada `public/scene/tools-frame.png`, `scripts/make-tools-frame.mjs`: parede refeita + quadro redesenhado; hotspot e `art.rect` 3,472% mais altos). O pôster "Ferramentas" do quadro grande foi removido a pedido do Eduardo (2026-12-04); as ferramentas aparecem nas miniaturas da prateleira (5.6).
- **Televisão** (hotspot `televisao`, `layout: "tv"`, pedido do Eduardo): no lugar dos três quadros da parede (o grande, o do meio e o de trás do monitor), maior (110 × 65 pixels de arte) e centralizada entre o mural e a estante, na perspectiva da parede (medida nos quadros que estavam ali: topo descendo 4,8% para a direita, base reta, lados verticais). Camada `public/scene/tv.png` (`scripts/make-tv.mjs`: parede refeita, incluindo as sombras dos quadros antigos, e TV de parede em pixel art, sem sombra, rente à parede; leva ~2,5 min). Na tela, `TvScreen` põe o vídeo do YouTube (`src/data/tv.ts`: cole o link em `url`) sem som, em loop, sem controles, por um iframe `youtube-nocookie` montado em 640×360 e reduzido até a tela, entortado nos cantos da tela (`art.quad`, CSS matrix3d); ampliado 1,3× para cortar as bordas do player (título, logo); carrega 1,5 s depois da página (não pesa no LCP); toca sempre, também com reduced-motion (pedido do Eduardo), e recebe "play" a cada 4 s pela API do player (`enablejsapi`), caso o navegador pause; sem link, barras de cor com "Vídeo em breve". Não escurece à noite (`art.glow`) e ilumina a parede (`screenGlows`). Clique → zoom + painel (`zoom/TvView.tsx`) com título, descrição e **"Ver no YouTube"** (nova aba).
- **Caneca e agenda em 3D** (`zoom/Object3DView.tsx`, three.js, mesmo componente da caneta e do copo): no zoom o objeto gira no centro com o design escolhido como textura. Estampa da caneca = volta inteira (≈ 2,4:1), com a **emenda embaixo da alça**: arte 1 (metade esquerda da estampa) de um lado e arte 2 (metade direita) do outro, como numa caneca personalizada (alça a oeste, uma arte ao sul, de frente, e a outra ao norte). A **alça** e o **fundo** ficam na cor principal da estampa escolhida (pedido do Eduardo: caneca preta, alça e fundo pretos); por dentro, cerâmica branca. Agenda: `images` = [frente, contracapa]; a contracapa vai na face de baixo (textura girada 180°, porque a face de baixo da caixa vem invertida); sem contracapa, a face fica lisa. No import, a capa aberta (contracapa à esquerda, frente à direita) vira as duas; `agendas/contracapa NN.png` substitui a contracapa da `capa NN`. As setas só trocam a textura. **Na cena**, ao sair, ficam com a **cor principal** do design escolhido (`src/lib/dominant-color.ts`): a caneca **recolore os pixels originais da arte** (`art.base` = `mug-base.png`, cada pixel mantém seu brilho relativo — faces, base, contorno), e a capa da agenda é pintada dessa cor. Máscaras e base: `scripts/measure-mug.mjs` e `scripts/measure-agenda.mjs`.
- **Copo d'água** (hotspot `copo`, `layout: "cup"`, pedido do Eduardo, 2026-12-09): o copo da mesa, ao lado da luminária, é um **copo ECO / térmico** (plástico ou isopor, **opaco**; pedido do Eduardo: nada de vidro), como a caneca: zoom → copo 3D cônico (`buildCup`) com a estampa cobrindo o copo **inteiro, do fundo à boca** (proporções do copo = as da arte: volta média = 2 × altura); fundo, borda enrolada e parte de dentro na cor principal da estampa; setas trocam; **na cena** o copo de vidro da arte é coberto por um copo **opaco** em pixel de 3 px (`art.kind: "cup"`, `drawCup` em `SlotArt.tsx`): formato do copo da arte (`cup.png`/`cup-base.png` por `scripts/measure-cup.mjs`), a frente da estampa (centro da arte 1) enrolada como num cilindro, sombra nas laterais e a boca na cor principal. Estampa: **3000 × 1500 px** (2 : 1), a volta inteira e a altura inteira do copo; como na caneca, arte 1 na metade esquerda (de frente) e arte 2 na direita (atrás), emenda de lado; partes transparentes do PNG mostram a cor do copo. Modelos em `art-source/pecas/copos/` (ou `copo/`; seção `copos` do import; desde 2026-12-10 são 3). Sem modelos, o copo não é clicável.
- **Celular** (`layout: "phone"`, hotspot `celular`): substitui a mesa digitalizadora da arte. A imagem-base não muda: `public/scene/phone-desk.png` (gerada por `scripts/make-phone.mjs`) refaz a madeira por cima da mesa digitalizadora e desenha um celular **deitado na mesa**, girado e na perspectiva do tampo, com a tela acesa para cima (`masks/phone-desk-screen.png` + `art.quad`). Fora do zoom, a tela mostra o topo da peça escolhida, encaixada em perspectiva; à noite a luz da tela ilumina a mesa (`screenGlows`). No zoom, a tela aparece **de frente no centro** (`zoom/PhoneView.tsx`), nítida, e rola sozinha (`PageView` com `stack`: as imagens da peça empilhadas; roda/arraste/↑ ↓ rolam); as setas da `PickerBar` trocam a peça e a escolha fica na tela. Peças mobile: imagens na largura de celular (ex.: 390 px; telas de 390×844 ou uma captura longa).
- **Porta-canetas** (`layout: "pen"`, como a caneca; pedido do Eduardo, 2026-12-08): zoom mostra uma caneta 3D (three.js, `buildPen` em `Object3DView.tsx`) girando no centro, com o design escolhido envolvendo o corpo; setas da `PickerBar` trocam o design. Arte: **3000 × 1000 px** (3 : 1), comprimento na horizontal (ponta à esquerda, topo/clipe à direita), volta na vertical (o meio da altura fica de frente; as bordas de cima e de baixo se encontram atrás, embaixo do clipe). Ponta, anéis e clipe metálicos. Os objetos 3D (caneta, caneca, copo, agenda) são desenhados em **resolução cheia** (canvas 2× reduzido pelo navegador, sem o pixel de 3 px, para logos e textos finos não sumirem), giram devagar e aceitam **zoom pela roda/pinça** (pedido do Eduardo, 2026-12-08). Designs em `art-source/pecas/caneta/` (ou `canetas/`; seção `canetas` do import). Ainda não muda a caneta desenhada no porta-canetas da cena.
- **Livros**: com `pdf` (a prévia), clicar abre o PDF no visualizador (iframe + "Abrir em nova aba"); no celular abre direto em nova aba.
- **Mural**: os papéis começam um pouco para dentro (`LEFT_INSET` em `board-layout.ts`), porque o mural é cortado pela borda esquerda da imagem. **Adesivos** (pedido do Eduardo): a folha de adesivos (`mural/arte 06.pdf`, ou qualquer arquivo com "adesivo" no nome) é recortada pelo import em adesivos soltos com borda branca de corte (`scripts/stickers.mjs`; adesivos avulsos em `mural/adesivos/` entram um por arquivo; **havendo avulsos, a folha não é mais recortada**: desde 2026-12-11 os 12 adesivos vêm dos PNGs recortados pelo Eduardo, renomeados `01 Rumo ao Bilhão.png` … `12 VISPE2030.png` na ordem dos slugs); cada um é uma peça (`sticker: true`) clicável, com título (o texto do próprio adesivo) e descrição em `DETAILS`. Os compridos vão para os vãos "wide".
- **Rascunhos** (hotspot `rascunhos`, `layout: "papers"`): os 4 papéis presos na lateral da mesa mostram os rascunhos (máscara e cantos por `scripts/measure-sketches.mjs`; os cantos dos dois papéis da esquerda, que se tocam embaixo da fita, foram ajustados à mão). Zoom → cada papel é um botão (`zoom/PapersView.tsx`) que abre o rascunho. Rascunhos reais em `art-source/pecas/rascunhos/` (seção `rascunhos` do import; desde 2026-12-07 são 4, um por papel). O **4º papel** (entre os da esquerda e o da direita) não existe na arte: camada `public/scene/paper4.png` + a parte dele na máscara `sketches.png`, por `scripts/make-paper4.mjs` (guarda a máscara original em `art-source/sketches-mask-3-papers.png`).
- **Guarda-roupa** (hotspot `guarda-roupa`, `layout: "wardrobe"`, pedido do Eduardo, 2026-12-04): a estante baixa da esquerda virou um vão único (sem livros, aparelhos, pastas, divisória nem prateleira do meio), com **um varão de ponta a ponta** (inclinado como a tábua de cima) e 18 moletons e camisetas **pendurados de lado**, grandes, quase encostando no chão (manga caída por cima, punho e barra canelados, capuz nas costas, cordão e bolso canguru na frente). Desenhados da direita para a esquerda, para a frente de cada roupa ficar por cima da vizinha. Camada `public/scene/wardrobe.png` gerada por `scripts/make-wardrobe.mjs` (pixel de 3 px, como as miniaturas; começa mais para dentro porque a borda esquerda da cena é cortada pelo enquadramento). O script também grava `src/data/wardrobe.json` (caixa de cada roupa, em %). Zoom → cada roupa é um botão (`zoom/WardrobeView.tsx`; a da esquerda fica por cima, por `z-index`) que abre uma peça, da esquerda para a direita. Peças em `art-source/pecas/roupas/` (seção `roupas` do import: cada imagem/PDF é uma peça; cada subpasta, uma peça com várias imagens). **Como os livros** (pedido do Eduardo): cada peça importada vira uma roupa pendurada, na **cor principal** da 1ª imagem (sem o fundo: transparente ou a cor da borda da foto, já que os mockups têm fundo escuro, creme ou branco; preto puro é clareado um pouco no desenho para não sumir no vão) e com o tipo pelo nome do arquivo/pasta (`canguru`/`hoodie`/`capuz` = moletom com capuz; `moletom`/`blusa`/`sweat` = moletom sem capuz, gola careca; senão camiseta; `GARMENT_TYPES` no import corrige nomes que não dizem, como `Modelo 1.png`), em `garment` no `catalog.json`; o import roda `make-wardrobe.mjs` sozinho. A quantidade de roupas é a de peças, espalhadas pelo varão (poucas: mais afastadas; muitas: mais apertadas). Desde 2026-12-10: 15 roupas reais (8 camisetas, 4 moletons sem capuz, 3 com capuz). Roupas mandadas como PNG transparente (frente sobre as costas) são montadas por `scripts/compose-roupas.mjs` no estilo das que já estavam: camiseta em fundo escuro em degradê (como a Roupa 2), canguru em fundo branco (como a Roupa 9); originais em `art-source/roupas-originais/`. Sem roupas importadas, um guarda-roupa de exemplo (18 roupas, cores fixas) e 4 placeholders clicáveis.
- **Sobre mim** (hotspot `sobre-mim`, `layout: "about"`, pedido do Eduardo, 2026-12-10): o personagem é o Eduardo, então clicar nele (cabeça e tronco) dá zoom e abre o painel "Sobre mim" (`zoom/AboutView.tsx`, ao lado da cena como a assistente; no celular, uma folha embaixo com × para fechar): foto, nome, profissão, o resumo (`about.summary`; vazio → a bio do LinkedIn de `contact.ts`; `about.ts` preenchido em 2026-12-11 com o PDF do LinkedIn, cidade Porto Alegre/RS, sem o aviso "Disponível para projetos e vagas" (ele está empregado; tirado também da assistente), idiomas português nativo e inglês intermediário; interesses ficam vazios, pedido do Eduardo), as seções de `about.ts` que estiverem preenchidas (serviços, experiência, formação, idiomas) e as ferramentas, cada uma numa **caixa que abre e fecha** (`<details>`, começa fechada; pedido do Eduardo, 2026-12-11), e, sempre aberto, **o contato** (LinkedIn, Instagram, WhatsApp, e-mail com "Copiar"; e-mail e telefone em pedaços no código, montados só no navegador), mais "Deixar um recado no caderno". O botão fixo **"Contato"** leva para cá e abre o painel já rolado até o "Fale comigo" (com o foco do teclado nele). O hotspot da tatuagem vem depois no array: o antebraço fica por cima.
- **Caderno de recados** (hotspot `recados`, `layout: "guestbook"`, pedido do Eduardo, 2026-12-10): um caderno de espiral com capa mostarda e etiqueta "RECADOS" no **assento da poltrona** (camada `public/scene/guestbook.png`, `scripts/make-guestbook.mjs`): é o livro que já estava na poltrona da arte, com a capa recolorida de mostarda (cada pixel mantém o brilho relativo; o braço da poltrona continua por cima), espiral na borda de trás, etiqueta e marcadores coloridos saindo das folhas, em pixel de 3 px. Antes ficava deitado na mesa, entre o celular e o copo, mas era pequeno demais para ver o que era (pedido do Eduardo, 2026-12-10, mudar de lugar). Zoom → o caderno aberto de frente (`zoom/GuestbookView.tsx`, papel pautado com o texto sempre em cima das linhas), folheado com as setas/← → (duas páginas; no celular uma): 1ª página = convite + "Escrever um recado"; depois os recados publicados (`src/data/recados.ts`), mais novos primeiro (texto, nome, data e, se for sobre uma peça, "sobre: <peça>", que abre a peça); a última página tem o formulário (nome, "Sobre": o portfólio em geral ou uma peça, agrupadas pelo objeto; recado até 600 letras). As páginas são divididas medindo a página de verdade. No visualizador, **"Deixar um recado sobre esta peça"** abre o caderno com ela marcada (`?foco=recados&sobre=<slug>`). **Sem banco de dados** (pedido do Eduardo): o recado enviado vai **por e-mail** para o Eduardo (rota `/api/recados`, POST → **Gmail do próprio Eduardo**, de si para si, com `nodemailer` por SMTP e uma "senha de app" do Google) com um trecho pronto; para publicar, cola-se o trecho em `src/data/recados.ts` e faz deploy. Nada aparece sozinho. Limite de 3 recados por IP a cada 10 min e campo escondido contra robôs. Variáveis `GMAIL_USER`, `GMAIL_APP_PASSWORD` e, opcional, `RECADOS_EMAIL_TO` (só no servidor, `.env.local` e Vercel; os endereços nunca vão no código); sem elas o GET responde `enabled: false` e o caderno diz "abre em breve" e não mostra o formulário.
- **Tatuagem** (hotspot `tatuagem`, peça única, pedido do Eduardo, 2026-12-04): o personagem é o Eduardo, que tem o braço fechado com uma tatuagem que ele mesmo montou. Na arte só o antebraço aparece (do pulso ao cotovelo; o resto do braço até o ombro fica embaixo da camiseta), então a tinta é desenhada nele: camada `public/scene/tattoo.png` gerada por `scripts/make-tattoo.mjs` (pele achada por flood fill até o contorno; só a tinta, multiplicada sobre a pele para manter a luz da arte; pixel de 3 px). O desenho vem de `art-source/pecas/tatuagem/` (seção `tatuagem` do import: todas as imagens da pasta = uma peça; o arquivo com `braco`/`manga` no nome, ou o primeiro, é a **manga planificada em pé**, ombro em cima e pulso embaixo; a parte de baixo, o antebraço, é enrolada no braço como num cilindro). O import roda `make-tattoo.mjs` sozinho. Desde 2026-12-11 **cada desenho é uma peça**: o do braço (`tatuagem_2 braco.jpg`, deuses) é `tatuagem` = **Tatuagem Mitologias** (tatuada nele mesmo, 2025; o hotspot abre esta); o samurai é `tatuagem-1` = **Tatuagem Oriental** (feita para Lucas Martins, sendo tatuada em 2026). O hotspot tem `pieceSet` (as duas): no visualizador, setas, ← → e swipe trocam de uma para a outra ("Peça 1 / 2", como a galeria do quadro; troca o `?peca=` sem novo passo no histórico; a outra imagem é pré-carregada). O braço continua com a Mitologias. `Piece.link` = botão externo no visualizador, logo abaixo do título ("Ver no Instagram": a Mitologias aponta para o carrossel do Instagram; a Oriental fica bloqueada, "em breve", até ficar pronta). Até lá, desenho geométrico **provisório** e placeholder "Tatuagem de exemplo". Clique → zoom + visualizador com a peça.
- **Coleção**: zoom e as peças aparecem no objeto. `shelf`: lombadas (cor + título, ou `spine.image`). `board`: papéis presos (até 6). `screen`: cada monitor é um **grupo de projetos** (`collection.title`); a tela mostra um projeto por vez em tela cheia, setas/← → trocam de projeto, clicar na imagem ou em "Ampliar" abre o visualizador com a galeria. No monitor direito os controles ficam à direita (a cabeça cobre a esquerda).
- URL: `?foco=<hotspot>` (zoom) e `?peca=<slug>`. ESC e o "voltar" do navegador desfazem um passo por vez; clicar fora do objeto ou em "← Voltar" sai do zoom.
- Abrir uma peça pela lista também dá zoom no objeto onde ela está.

### 5.6 Detalhes animados e interativos
- Relógio da prateleira com a hora real (fonte 3×5 desenhada em canvas, dois-pontos piscando).
- **Dia/noite pela hora local** (`src/lib/daylight.ts`): amanhecer 6–8h, dia 8–17h, fim de tarde 17–19h, noite 19–6h. Céu da janela (máscara exclui a luminária), estrelas e janelas dos prédios acesas à noite, tom do quarto (as telas não escurecem). `?hora=21` força uma hora para testar.
- **Luminária** clicável (hotspot com `action: "lamp"`): acende/apaga; apagada à noite, o quarto fica mais escuro e as telas iluminam mais.
- Fumaça do café, LEDs do gabinete piscando.
- **Miniaturas das ferramentas** (pedido do Eduardo): na prateleira da esquerda, no lugar do vaso de planta e do notebook fechado, 6 ícones 3D em pedestais (Figma, Ps, Ai, Id, Pr, Ae): camada `public/scene/figurines.png` gerada por `scripts/make-figurines.mjs` (parede e tampo refeitos). Desenhadas com pixel de 3 px (metade do pixel de arte) para as letras ficarem legíveis, e na perspectiva da prateleira: a fila sobe 5% para a direita e a profundidade vai para cima e para a esquerda (por isso aparece o lado esquerdo de cada peça). Decorativas, sem clique. O Eduardo pode mandar fotos de referência para refazer.
- **Caixa de som** (estilo Echo Dot 5ª geração, sem logo) no lugar do vaso com gravetos da mesa: camada `public/scene/echo-dot.png` (fundo refeito + esfera em pixel art com o anel de luz azul), gerada por `scripts/make-echo.mjs`; à noite o anel ilumina a mesa (`screenGlows`). A imagem-base não muda.
- **Assistente com IA** (hotspot `assistente`, `layout: "assistant"`, pedido do Eduardo): clicar na caixa de som dá zoom e abre uma conversa (`zoom/AssistantView.tsx`; no celular vira uma folha embaixo da cena). O visitante pergunta sobre o Eduardo; a rota `src/app/api/ask/route.ts` chama a **API do Gemini** por `fetch` (sem dependência), com a chave em `GEMINI_API_KEY` (`.env.local` e variáveis da Vercel; modelo opcional em `GEMINI_MODEL`, padrão `gemini-3.8-flash`, ver `.env.example`). Se o modelo estiver sobrecarregado (503) ou fora do ar, a rota tenta reservas "lite" na ordem de `FALLBACK_MODELS`. Sem chave, responde que está desligada. A IA usa **só** os fatos de `src/data/about.ts` (rascunho vazio para o Eduardo preencher) e `contact.ts` (`src/lib/assistant-knowledge.ts` monta as instruções): não inventa, manda para o botão Contato o que não souber e não escreve e-mail/telefone. Respostas curtas, no idioma da pergunta; "Ouvir" lê em voz alta com a **voz do Gemini** (rota `src/app/api/speak/route.ts`, modelos TTS, voz em `GEMINI_VOICE`, padrão Aoede; o áudio de cada resposta é guardado para ouvir de novo); se a voz falhar ou a cota acabar, usa a voz do navegador (as mais naturais primeiro). Enquanto pensa ou fala, o anel azul pulsa. Limite simples de 20 perguntas por IP a cada 10 min.
- Dedos digitando: sprites dos dedos sobre um fundo com o teclado reconstruído (`public/scene/hands/`, gerados por `scripts/measure-hands.mjs`); os dedos levantam 1 pixel de arte e batem de volta. Mexer a mão inteira exigiria quadros de animação desenhados.
- Tudo desligado com reduced-motion. Máscaras da janela/luzes: `scripts/measure-extras.mjs`.
- **O que é clicável** (`SceneHints.tsx`): no computador, na primeira visita os contornos de todos os objetos piscam em sequência com o aviso "Clique nos objetos para explorar" (`?intro=1` mostra de novo); depois, um brilho pixelado aparece num objeto por vez, em rodízio, a cada ~3 s (some com o mouse sobre um objeto). No celular (toque), um marcador balança acima de cada objeto até a pessoa abri-lo (lembrado no navegador). Sem animação com reduced-motion.

### 5.7 Computadores (pedido do Eduardo, fora das fases originais)
- **Monitor principal (esquerdo) = área de trabalho** (`collection.layout: "desktop"`, `zoom/DesktopView.tsx`): sistema fictício com visual próprio — **sem logo, ícones ou nomes da Microsoft/Windows**. Papel de parede, ícones de pastas (`collection.folders`) e de imagens soltas (peças fora de pastas), barra de tarefas com relógio real e cursor pixel que segue o mouse dentro da tela.
- **Conteúdo real** (desde 2026-12-04): `art-source/pecas/monitor/` (seção `monitor` do import). Cada pasta de lá vira uma pasta da área de trabalho (com o mesmo nome; `_s` vira `'s`, `_` vira espaço e o número do começo só dá a ordem: `02_Phill_s_Burguer` → "Phill's Burguer"; pastas vazias não aparecem); dentro dela, cada imagem é uma peça, cada PDF é uma peça com **todas as páginas** como galeria, e cada subpasta (ex.: `Logos`, `Posts`) vira uma **pasta dentro da pasta** (`DesktopFolder.parent`; abre outra janela, com uma peça por imagem). Arquivos soltos ficam soltos na área de trabalho. **Estrutura por empresa** (2026-12-11, o Eduardo organizou com o Gemini): `01_Vispe`, `02_Phill_s_Burguer`, `03_Spot_U`, `04_G2P_Tech`, `05_UniDiFranco`, `06_Judice`, cada uma com `00_Apresentação`, `01_MIV_e_Diretrizes`, `02_Logos_e_Assinaturas`, `03_Cores_e_Tipografia`, `04_Padrões_e_Elementos` e `05_Aplicações_e_Posts` (só dois níveis: pasta e subpasta). Títulos vêm dos nomes, sem o formato no fim (`Cardápio JPEG.jpg` → "Cardápio"); categoria "Identidade visual" só quando o nome diz (identidade/brand/logo). A pasta "Em andamento" foi tirada a pedido do Eduardo (o código dos projetos em andamento, `wip` e `WipViews.tsx`, ficou, sem peças). Nomes de ícone compridos: 2 linhas e reticências.
- Clique seleciona, segundo clique/duplo clique/Enter abre. Pasta abre janela com as imagens; imagem abre janela com a peça e "Ampliar" leva ao `PieceViewer`. Janelas arrastáveis pela barra de título, fecham no × ou ESC (uma por vez, antes de sair do zoom).
- Fora do zoom, `SlotArt` desenha uma miniatura pixelada da mesma área de trabalho (geometria compartilhada em `src/lib/desktop-layout.ts`).
- Na arte, a tela esquerda é um trapézio (monitor levemente virado). **Fora do zoom**, a miniatura segue essa perspectiva (plano girado em Y, `planeStyle`) para casar com a cena. **Com zoom**, a área de trabalho fica **reta e de frente**, ocupando o retângulo inteiro da tela (`art.rect`, sem máscara) — cobre as pontas inclinadas da moldura.
- **Projetos em andamento** (peças com `wip: { stage, url?, view? }`) ficam na pasta **"Em andamento"** da área de trabalho e abrem **dentro da janela, sem o `PieceViewer`** (`zoom/WipViews.tsx`), com a etapa em texto ("Rascunho", "Em produção", "Em revisão"). Cada tipo do seu jeito (`wip.view`, ou deduzido): `page` = landing page rolando sozinha (roda/arraste/setas rolam e pausam); `book` = capa sozinha e depois páginas em pares; `gallery` = uma imagem por vez (identidade, quadro…). Escolher um deles na lista abre a janela dele na área de trabalho.
- **Monitor secundário (direito) = sites** (hotspot `monitor-direito`, `collection.layout: "browser"`, pedido do Eduardo, 2026-12-10): os sites que ele desenhou e desenvolveu (Tecnomola, Vispe Capital, Judice, UniDiFranco; ele pediu para destacar **design, UI/UX e fotos**). Navegador fictício com **uma aba por site** e a barra de endereço. Fora do zoom, `SlotArt` (`drawBrowser`) desenha as abas e o topo do site escolhido (geometria em `src/lib/browser-layout.ts`). Com zoom (`zoom/SitesView.tsx`, máscara `screen-r-zoom.png` e a cabeça desfocada por cima), a página inteira **rola sozinha** (`PageView` com `stack`; roda/arraste/↑ ↓ rolam), as abas (ou ← →) trocam de site e um painel embaixo, fora da cena (no celular fica abaixo dela), mostra o nome, "Design · UI/UX · Fotos · Desenvolvimento" com a plataforma (UniDiFranco em WordPress; os outros, desenvolvimento sob medida) e, quando houver, uma nota sobre a versão publicada (Vispe: versão entregue pelo Eduardo, na Vercel, porque o site oficial recebeu ajustes da equipe interna da empresa; Tecnomola e Judice: em aprovação pelo cliente, link da homologação na Vercel), setas, **"Abrir site ↗"** (nova aba) e "Recado" (caderno com o site marcado). A escolha fica na tela ao sair. Sites não abrem o visualizador: escolher na lista ou um link `?peca=site-…` dá zoom no monitor com a aba dele. **Capturas**: a página inteira na largura de computador (1440), em `art-source/pecas/sites/NN Nome.png` (seção `sites` do import, cortada em blocos de 1800 px para carregar aos poucos); link, plataforma e nota vão em `SITES` (`src/data/sites.ts`; sem entrada lá o site fica de fora; não usar "do zero", pedido do Eduardo). Feitas com o Chrome do Playwright: rolar a página até o fim antes da foto (animações de entrada), recusar o aviso de cookies, trocar vídeos do YouTube pela capa e, em seções presas na rolagem (Vispe), montar com quadros da seção em movimento. O contato que ficava nesse monitor foi para o **"Sobre mim"** do personagem (5.5).
- Textos das telas: a camada interna é desenhada 4× maior e reduzida (`--dk` = 1cqw da cena), porque o celular impõe um tamanho mínimo de fonte.

## 6. Modo debug de hotspots (importante)

Como as posições são calibradas à mão, implementar `DebugLayer`, ativado por `?debug=1`:
- Mostra todos os hotspots com contorno e `id`.
- Permite **desenhar um retângulo com o mouse** sobre a cena e imprime no console e na tela o objeto `rect` em % pronto para colar em `hotspots.ts`.
- Opcional: arrastar/redimensionar retângulos existentes e copiar o JSON atualizado.
- Não deve aparecer em produção sem o parâmetro.

## 7. Visualizador (`PieceViewer`)

- Modal em tela cheia com fundo escurecido, animado com Framer Motion (fade + leve scale).
- Mostra: imagem da peça, título, descrição, categoria, ano, ferramentas.
- **Zoom/pan:** zoom por roda do mouse, duplo clique/toque e botões `+ / −`; arrastar para mover quando ampliado. Pinça no mobile.
- **Galeria:** quando `images.length > 1`, setas (teclado ← →, botões e swipe) e indicador "2 / 8".
- **Fechar:** ESC, clique no fundo e botão X.
- **Foco:** focus trap enquanto aberto; devolver o foco ao hotspot ao fechar; `role="dialog"`, `aria-modal="true"`, `aria-labelledby`.
- Bloquear scroll do body enquanto aberto.
- **URL:** refletir a peça aberta em `?peca=<slug>` (usar `history.pushState`/`useSearchParams`), para que um link abra direto a peça. Voltar do navegador fecha o modal.
- Carregar imagens da peça com `next/image` ou `<img loading="lazy">`; pré-carregar a próxima da galeria.

## 8. Mobile e acessibilidade

- Em telas estreitas, a cena continua escalando proporcionalmente; hotspots pequenos devem ter área de toque mínima efetiva de ~44px (aumentar a área clicável com padding invisível, sem mexer no `rect` base).
- Botão fixo "Ver lista de peças" abre `PieceList` (lista simples e acessível com miniaturas), alternativa a clicar na cena. Grupos = objetos da cena (objeto com uma peça só vira grupo com o nome dele; peça fora de objeto entra no grupo de mesma categoria, senão "Outros"); cada peça mostra categoria · cliente · ano.
- Contraste adequado nas etiquetas e controles. Navegação 100% por teclado (Tab percorre os hotspots em ordem visual).
- Respeitar `prefers-reduced-motion`.

## 9. Performance

- Cena: uma única imagem otimizada (PNG/WebP sem suavização que borre o pixel). Verificar que a compressão não destrói o pixel art.
- Peças: gerar `thumb` e `full` em WebP; carregar `full` só ao abrir o visualizador.
- Alvo: LCP < 2,5 s em 4G; sem layout shift (reservar o espaço da cena com `aspect-ratio`).

## 10. Conteúdo inicial (placeholder)

**Peças reais (desde 2026-12-02):** quadros (10), livros (29, com PDF), mural (12 artes + 12 adesivos recortados da folha), canecas (4), canetas (3), copos (3) e agendas (3, frente + contracapa) vêm de `src/data/catalog.json`, gerado a partir de `art-source/pecas/` (o Eduardo coloca as artes lá e roda-se `node scripts/import-pieces.mjs`: WebP + miniaturas em `public/pieces/`, PDFs do mural viram imagem, capa = capa.png/jpg/pdf ou 1ª página). **Livros: só uma prévia vai para o site** (~20% das páginas, mínimo 6, `previa.pdf`; se passar de 3 MB, páginas em JPEG ~150 dpi quando fica menor); o visualizador mostra "Prévia: X de Y páginas" (`Piece.pdfPages`). Títulos vêm das pastas/arquivos; descrição, ano e ferramentas vão em `DETAILS` em `pieces.ts`, só quando o Eduardo informar. **Títulos e descrições em lotes** (2026-12-11): o Claude escreve um rascunho pelo que vê na arte (sem inventar cliente, ano, ferramentas ou autoria), o Eduardo revisa numa planilha (`art-source/revisao/lote-N.csv`) e o revisado vai para `DETAILS`. Lote 1 (quadros, mural, adesivos) e lote 2 (livros, roupas, canecas, canetas, copos, agendas, rascunhos) feitos; falta o monitor. Livros: ele fez capa, diagramação, artes e imagens, o texto não é dele. Rascunhos (fliperama da Código Kid): só a adesivação é dele. Monitor (desde 2026-12-04) e tatuagem também vêm do catálogo; roupas e rascunhos (4) também; sites (4, seção `sites`) também; o celular continua com placeholders; o vídeo da TV está em `src/data/tv.ts` (falta a descrição). `node scripts/import-pieces.mjs mural agendas` refaz só essas seções (o resto do catálogo fica).

Enquanto o Eduardo não envia as peças reais, usar **placeholders claramente marcados** (ex.: imagem cinza com o texto "Peça de exemplo") e títulos genéricos. **Nunca inventar projetos, clientes ou créditos.** O catálogo real é fornecido pelo Eduardo.

### Hotspots iniciais (aproximados, para a imagem de referência 1376×768)

Valores em % — **devem ser calibrados no modo debug**.

| id | objeto | left | top | width | height |
|---|---|---|---|---|---|
| televisao | TV de parede (no lugar dos três quadros, entre o mural e a estante) | 18.75 | 7.0 | 16.0 | 16.9 |
| quadro-cidade | quadro da direita (editável, esticado) | 64.0 | 7.4 | 6.1 | 20.0 |
| mural-cortica | mural de cortiça | 0.0 | 20.2 | 14.2 | 22.1 |
| estante-grande | estante de livros (topo) | 39.2 | 11.7 | 23.3 | 20.8 |
| monitor-esquerdo | monitor esquerdo | 31.8 | 33.2 | 21.8 | 23.4 |
| monitor-direito | monitor direito (sites, navegador com abas) | 53.9 | 32.8 | 19.0 | 21.2 |
| sobre-mim | o personagem: cabeça e tronco ("Sobre mim" + contato) | 53.05 | 35.2 | 14.8 | 37.0 |
| guarda-roupa | estante baixa da esquerda (guarda-roupa) | 0.0 | 56.5 | 19.0 | 22.3 |
| agenda | agenda na mesa (capa trocável, em 3D no zoom) | 34.0 | 68.4 | 8.3 | 4.6 |
| tatuagem | antebraço do personagem (tatuagem) | 48.1 | 65.5 | 7.5 | 8.3 |
| rascunhos | papéis presos na lateral da mesa | 22.9 | 69.8 | 10.2 | 17.4 |
| copo | copo d'água ECO, ao lado da luminária | 82.3 | 54.8 | 3.3 | 8.4 |
| celular | celular deitado na mesa (no lugar da mesa digitalizadora) | 72.3 | 61.4 | 3.0 | 4.4 |
| recados | caderno de RECADOS no assento da poltrona | 87.3 | 84.0 | 5.7 | 6.7 |
| janela | janela | 76.9 | 5.2 | 18.0 | 46.0 |

Cada hotspot começa com `pieceSlug: null` ou apontando para uma peça placeholder.

## 11. Fases de execução

Trabalhar **uma fase por vez**, entregando algo rodando ao final de cada uma e esperando a confirmação do Eduardo antes de avançar.

**Fase 1 — Protótipo funcional**
1. Projeto Next.js + TS strict + Tailwind + Framer Motion.
2. `RoomScene` com imagem-base e camada de hotspots em %.
3. `Hotspot` com hover, foco, tooltip e abertura do viewer.
4. `PieceViewer` com fechar (ESC/fundo/X), foco e URL `?peca=`.
5. `WebcamOverlay` (REC, timestamp, vinheta, scanlines).
6. `DebugLayer` (`?debug=1`) com desenho de retângulos.
7. 5 peças placeholder.

**Fase 2 — Visualizador completo**
Zoom/pan, galeria com swipe/teclado, pré-carregamento, `PieceList` mobile.

**Fase 3 — Conteúdo real e arte final**
Trocar a imagem-base pela arte final em alta resolução, recalibrar hotspots no debug, importar as peças reais e otimizar imagens.

**Fase 4 — Extras (opcional, só se o Eduardo pedir)**
Tela inicial com o quarto isométrico e transição de zoom para a cena da mesa; hotspots de "Sobre" (janela) e "Contato" (caderno); i18n pt/en; integração ao portfólio principal.

## 12. Regras para o Claude

- Siga a ordem das fases. Não implemente itens de fases futuras sem pedido.
- Não altere nem recorte a imagem-base. Ela é arte do Eduardo.
- Não invente conteúdo de portfólio (projetos, clientes, métricas, depoimentos).
- Não adicione dependências sem perguntar.
- Ao terminar cada fase: rode `tsc --noEmit` e o lint, abra o projeto e confira desktop e mobile, depois resuma em poucas linhas o que foi feito e o que falta.
- Se algo neste arquivo estiver ambíguo ou conflitar com o código existente, pergunte em vez de assumir.