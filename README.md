<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0f172a,50:6366f1,100:06b6d4&height=190&section=header&text=Portfolio%20Design&fontSize=48&fontColor=ffffff&fontAlignY=38&desc=Portf%C3%B3lio%20de%20design%20interativo%3A%20um%20quarto%20em%20pixel%20art%20visto%20por%20webcam&descSize=17&descAlignY=60" alt="Portfolio Design" />

<img src="https://skillicons.dev/icons?i=nextjs,ts,tailwind,react,threejs,vercel&theme=dark" height="42" alt="Stack" />

<br/><br/>

<!-- Quando o site estiver publicado, troque a URL e descomente o botão:
<a href="https://SEU-SITE.vercel.app"><img src="https://raw.githubusercontent.com/Delazzeri/Delazzeri/main/assets/btn-demo.svg" height="36" alt="Ver site" /></a>
-->

</div>

<br/>

## Sobre

Portfólio de **design gráfico** apresentado como uma **cena em pixel art vista por uma webcam**: um estúdio com o designer de costas na mesa, dois monitores, estantes, quadros e um mural. Cada objeto da cena é uma peça real do portfólio, e clicar nele dá zoom e abre a peça.

> Projeto pessoal em desenvolvimento, usado como peça de portfólio.

A arte-base da cena é um desenho do próprio Eduardo, que não é alterado: as peças são desenhadas por cima, **pelo código**, dentro dos quadros, das telas e do mural.

## O que a cena tem

| Objeto | O que acontece ao clicar |
| --- | --- |
| **Quadros** | Zoom no quadro, com setas para trocar a peça exibida |
| **Estantes** | Lombadas dos livros; cada livro abre um **PDF de prévia** no visualizador |
| **Mural de cortiça** | Papéis presos com alfinete, clicáveis no zoom |
| **Monitor esquerdo** | Área de trabalho fictícia, com pastas, janelas arrastáveis e a pasta "Em andamento" |
| **Monitor direito** | Contato: navegador fictício com abas de LinkedIn, Instagram, e-mail e WhatsApp |
| **Caneca, agenda e caneta** | Objetos em **3D** (three.js) que giram no zoom, com o design escolhido como textura |
| **Celular** | Tela de frente, com uma peça mobile rolando sozinha |
| **Caixa de som** | **Assistente com IA** (Gemini) que responde sobre o Eduardo, com voz |
| **Luminária** | Acende e apaga |

E mais alguns detalhes:

- **Efeito webcam:** indicador REC, data e hora reais, vinheta e scanlines.
- **Dia e noite pela hora local:** céu da janela, estrelas, prédios acesos e tom do quarto mudam ao longo do dia.
- **Detalhes animados:** relógio da prateleira com a hora real, dedos digitando, fumaça do café e LEDs do gabinete.
- **Visualizador de peças** com zoom e arraste feitos à mão, galeria com teclado e swipe, e foco gerenciado.
- **Links compartilháveis:** `?peca=<slug>` abre uma peça e `?foco=<objeto>` abre um zoom.
- **Alternativa acessível:** botão "Ver lista de peças" com as mesmas peças em lista, para teclado e celular.
- **Respeita `prefers-reduced-motion`:** animações e parallax são desligados.

## Decisões de projeto

- **Coordenadas em porcentagem.** Hotspots, áreas de arte e máscaras são definidos em % da imagem-base, nunca em pixels, para escalar com a cena em qualquer tela.
- **Máscaras para a profundidade.** Cada área onde uma peça aparece tem uma máscara PNG com alfa, que recorta o que fica na frente (a cabeça diante do monitor direito, por exemplo).
- **Medição por script.** Retângulos, cantos em perspectiva e máscaras foram medidos automaticamente por scripts em `scripts/`, comparando a cena vazia com a cena preenchida. Se a arte mudar, a medição se refaz.
- **Zoom como câmera.** O zoom é uma transformação na camada da cena, calculada por `fitCamera`, com Motion; é instantâneo quando há `prefers-reduced-motion`.
- **three.js sob demanda.** A biblioteca 3D só é carregada nos zooms que a usam.
- **Conteúdo em dados tipados.** O catálogo vive em arquivos TypeScript e JSON, sem banco de dados. Os campos já aceitam `pt` e `en`.
- **Assistente que não inventa.** A IA responde **somente** com os fatos de `src/data/about.ts` e `contact.ts`; o que não souber, ela encaminha para o monitor de Contato. E-mail e telefone nunca entram no texto da IA.
- **Prévia, não o livro inteiro.** Dos PDFs de livros, só uma prévia vai para o site (cerca de 20% das páginas).

## Stack

| Camada | Escolha |
| --- | --- |
| Framework | Next.js 16 (App Router) e React 19 |
| Linguagem | TypeScript em modo `strict` |
| Estilo | Tailwind CSS v4 |
| Animação | Motion |
| 3D | three.js |
| IA | API do Gemini (texto e voz), chamada por `fetch` em rotas do servidor |
| Scripts de arte | Node, `pdf-lib` e `pdf-to-img` |
| Deploy | Vercel |

## Estrutura

```
src/
  app/
    page.tsx · layout.tsx
    api/ask/ · api/speak/     # assistente (texto) e voz
  components/
    scene/                    # cena, hotspots, webcam, luz do dia, detalhes animados
      zoom/                   # visões de cada objeto: estante, mural, telas, 3D, celular, assistente
    viewer/                   # visualizador de peças: modal, zoom e arraste, galeria
    ui/                       # lista acessível de peças
  data/                       # peças, hotspots, contato, sobre, catálogo gerado
  lib/                        # câmera, luz do dia, layouts, base de conhecimento da assistente
  types/
public/
  scene/                      # cena em 3 larguras, máscaras e camadas redesenhadas
  pieces/<slug>/              # imagem completa e miniatura de cada peça
scripts/                      # importação de peças e medição de máscaras e áreas
art-source/                   # PNGs originais da cena (não são servidos)
```

## Como rodar

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000). A cena funciona sem nenhuma variável de ambiente; só a assistente depende delas.

| Variável | Uso |
| --- | --- |
| `GEMINI_API_KEY` | chave da API do Gemini; sem ela, a assistente responde que está desligada |
| `GEMINI_MODEL` | opcional, modelo do Gemini usado nas respostas |
| `GEMINI_VOICE` | opcional, voz da assistente |

## Parâmetros de URL

| Parâmetro | Efeito |
| --- | --- |
| `?peca=<slug>` | abre uma peça direto |
| `?foco=<objeto>` | abre a cena já com zoom em um objeto |
| `?debug=1` | modo debug: mostra os hotspots e permite desenhar retângulos em % para colar em `hotspots.ts` |
| `?hora=21` | força a hora do dia, para testar a luz |
| `?intro=1` | mostra de novo os contornos de dica dos objetos |

## Como adicionar peças

As artes ficam numa pasta local `art-source/pecas/` (não versionada). Um script converte tudo para WebP com miniaturas, gera as prévias dos PDFs e atualiza o catálogo:

```bash
node scripts/import-pieces.mjs
```

Títulos, descrições, ano e ferramentas de cada peça ficam em `src/data/pieces.ts`, e a posição de cada objeto na cena em `src/data/hotspots.ts`.

## Scripts

| Comando | Ação |
| --- | --- |
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` / `npm run start` | build de produção e servidor |
| `npm run lint` | ESLint |

A especificação completa da cena, das fases e das convenções está em [CLAUDE.md](./CLAUDE.md).
