# Star Rangers — O Despertar

RPG 2D em pixel art sobre cinco Rangers que investigam a origem dos cristais ancestrais. Explore um mundo conectado, colete recursos, enfrente criaturas em tempo real com raios e habilidades elementais e preserve a campanha original até o Imperador do Eclipse.

![Inventário](screenshots/inventario.png)
![Combate em tempo real](screenshots/combate-tempo-real.png)

## Como jogar

**[Baixar `Star-Rangers.html`](https://github.com/ryuhhero133-sketch/star-rangers/raw/refs/heads/main/Star-Rangers.html)** e abrir no navegador. A versão portátil roda offline, sem instalação e sem conta.

Para rodar a versão editável, clone ou baixe o repositório, mantenha a pasta `assets/` junto de `index.html` e abra a página no navegador.

| Ação | Teclado |
| --- | --- |
| Mover / navegar | WASD, setas ou clique no cenário |
| Interagir / confirmar | E, Espaço ou Enter |
| Disparar raio no campo | J, X, Espaço ou clique |
| Habilidade elemental (4 EN) | K ou 1–5 |
| Trocar líder | R |
| Escudo / inventário moderno | I |
| Mapa-múndi | P |
| Tela cheia | F |
| Som | M |

No celular, use o direcional e os botões **A**, **S** e **B** na tela. O jogo salva no armazenamento local do navegador. Use **Continuar** na tela inicial.

## Nesta versão

- **Combate de campo em tempo real:** clique ou pressione J/Espaço/E perto de uma criatura para lançar o raio do líder. K, 1–5 ou S lançam habilidades elementais (fogo, gelo, natureza, raio em cadeia e luz). Inimigos também atiram e elites/chefes usam habilidades com aviso no chão. Abates dão EXP, créditos e materiais, com renascimento persistente.
- **Inventário moderno:** painel em tela cheia com abas TODOS / EQUIP. / MATERIAIS / CONSUMÍVEIS, herói e espaços de equipamento, grade de itens, detalhes, mochila e créditos. Poções e elixires funcionam de verdade; materiais vêm da coleta e dos abates.
- **Mundo expandido:** Cidade Estelar, Laboratório, Templo e Fortaleza ganharam uma extensão ao sul (560×480). A Floresta Cristalina vai até 640 px de altura. As sete áreas de expedição passaram para 1024×560, com 10 criaturas, 7 veios de coleta e rotas em ambos os sentidos.
- **Campanha preservada:** os três cristais do Templo, os recrutamentos, os selos e as três fases do Imperador continuam funcionando, com batalhas de história por turnos.
- **Tela cheia e HUD:** HUD em dock inferior com retrato, nível, PV, EN, créditos, objetivo e barra de cinco habilidades clicável.

## Controles do inventário

Setas/WASD movem a seleção; E/Espaço usa o item ou confirma; Tab ou 1–4 trocam a aba; Z/X alternam o herói; I, Esc ou o botão X fecham.

## Estrutura

- `index.html`, `style.css`, `game.js`, `art.js`, `engine.js` — jogo editável.
- `assets/manifest.json`, `assets/maps/*.json` — dados de sprites, tilesets, mapas, rotas e criaturas.
- `assets/data.js` — pacote compilado para carregar também via `file://`.
- `assets/pkg/` — atlas de execução em pixel art.
- `Star-Rangers.html` — release offline em um arquivo.
