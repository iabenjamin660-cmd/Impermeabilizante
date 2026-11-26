# Revisão visual — Oliveira Impermeabilizações (novo site)

Capturas reais desta sessão (Chrome headless, scripts da skill e Playwright):
- `.site-quality/evidence/desktop-hero.jpg` — primeira tela a 1440: foto real da cobertura com manta, caixa azul-marinho com h1 "Manta asfáltica com 10 anos de garantia" e um botão. Lê-se em 5 s o que é e o que fazer.
- `.site-quality/evidence/camadas-3d.jpg` e `camadas-3d-manta.jpg` — cena WebGL renderizada de verdade: corte da laje com concreto, primer, manta (faixas sobrepostas, emendas que acendem durante a solda e esfriam) e proteção mecânica. As camadas se separam ao entrar na tela; clicar numa camada a levanta e esmaece as outras; arrastar gira a peça. Confirmado no navegador.
- `.site-quality/evidence/desktop-garantia.jpg` — garantia: texto à esquerda, foto real do teste de estanqueidade (laje alagada) à direita.
- `.site-quality/evidence/mobile-390.jpg` — celular a 390: hero, serviços, 3D e depoimentos sem sobreposição; nav reduzida a "Oliveira".

Movimento observado: entrada do hero no carregamento; foto do "problema" revela como cópia de laboratório (picture-develops); "Como fazemos" segura a tela e troca 3 fotos de obra com o scroll (photo-chapters); lista de serviços troca a foto ao passar o mouse/tocar; 3D interativo; hovers nos botões.

Problemas corrigidos após olhar: título quebrado com hífen no hero (trocado o texto); 3D cortado e botão fora do lugar; bug de brilho das emendas que ficava branco; seção de clientes com meia tela vazia; serviços invadindo a seção seguinte no celular; logos estourando a 320 px; espaço duplo no nome do menu.

Pendências honestas (checador da skill): avisos de "phone-number" (é o WhatsApp real do cliente), "effects-fit"/"shader-lint" (o 3D é exigência do projeto; Three.js compila normalmente), "nav-covers"/"container-edges" do botão flutuante do WhatsApp (obrigatório pelo AGENTS.md). As fotos são do próprio cliente, algumas em baixa resolução (teste de estanqueidade, 490 px de largura) — vale pedir os originais.

## Rodada de animação
Capturas: `.site-quality/evidence/anim-desktop.jpg`, `anim-mobile.jpg`, `anim-d-hero-2.jpg`.
Observado no navegador: chuva desenhada em canvas sobre a foto de abertura (gotas inclinadas e respingos achatados sobre a manta), foto se aproximando devagar no carregamento; blocos de cada seção sobem 32 px com atraso escalonado ao entrar na tela (captura "servicos-entrando" mostra o meio da transição); faixa de logos se move continuamente (transform medido mudou de -240 para -282 px em 1 s) e pausa no mouse. Com "reduzir movimento" do sistema, nada disso roda e tudo aparece parado.
