# Eternal Tower — Infinite Siege

Uma defesa em tempo real no Vale das Ruínas, em português. A arena é renderizada com Three.js. Em navegadores sem WebGL 2, o jogo usa Canvas 2D e mantém as mesmas regras.

## Jogar

Abra o HTML portátil em um navegador atualizado ou inicie o projeto local. Na primeira partida, toque em **Iniciar cerco**. A torre escolhe alvos e atira automaticamente. O pulso atinge a horda e atordoa os sobreviventes. Sua recarga é de oito segundos.

- Arraste para mover a câmera. Use dois dedos, a roda do mouse ou os botões laterais para aproximar e afastar.
- Toque em uma das bases iluminadas ou em **Módulos** para construir. O canhão custa as 12 unidades iniciais de liga. Desmontar devolve metade da liga investida, arredondada para baixo.
- Abra **Forja** para gastar créditos. Em **Energia**, distribua a potência entre ataque, defesa e regeneração. Em **Mira**, altere as prioridades.
- A cada nível, escolha uma das três melhorias oferecidas. Os painéis, a troca de aba e as escolhas interrompem a ação.
- Use **P** para pausar, **Esc** para fechar painéis e **Espaço** para iniciar ou usar o pulso quando nenhum botão tiver foco.
- A partida e o recorde são locais à sessão da página. Recarregar limpa ambos. Jogar novamente preserva o recorde.

## Desenvolvimento

O projeto usa o fluxo original de React, TypeScript, TanStack Start e Vite do [projeto Lovable](https://lovable.dev/projects/cb718090-9d02-4246-b998-8ca2fbdb565f). A versão testada do ambiente usou Node.js 24 e Bun 1.3.14 para instalar o arquivo de dependências travado.

```sh
bun install --frozen-lockfile
npm run dev -- --host 127.0.0.1
```

Também é possível instalar com `npm install`. Abra o endereço indicado pelo Vite.

```sh
npm test
npx tsc --noEmit
npm run lint
npm run build
npm run build:portable
```

O último comando gera `dist/Eternal-Tower.html` com código, estilos, fontes, ícone e avisos de licença incorporados. Pode ser aberto sem servidor. O build principal mantém a divisão por rota e carrega a arena de forma assíncrona.

## Arquitetura

- `src/lib/tower-game.ts` contém a simulação determinística. A classe Battle recebe uma semente e avança 1/60 s a cada passo. Um índice espacial agrupa alvos por células de duas unidades. Objetos de inimigos, disparos e efeitos retornam aos respectivos conjuntos reutilizáveis. O limite de 300 inimigos simultâneos adia novos surgimentos sem descartar a fila da horda.
- `src/game/session.ts` coordena o relógio, os controles e o áudio sintetizado. A câmera altera somente a projeção. O relógio limita o intervalo recuperado após travamentos a 200 ms para evitar saltos grandes. A interface recebe atualizações periódicas independentes dos passos.
- `src/game/art.ts` cria o terreno, os modelos e as texturas procedurais originais. O campo usa lotes de InstancedMesh. `arena.ts` controla luz, câmera, partículas e qualidade. Nos níveis baixo e médio, a cor e a profundidade da geometria fixa são recalculadas quando a câmera ou a resolução muda. A cena dinâmica continua em 3D. A qualidade automática considera o FPS medido. A opção Ultra aumenta o limite de resolução e usa sombras suaves.
- `src/game/fallback.ts` é o renderizador simplificado. `src/game/Siege.tsx` monta o painel de comando e os diálogos. As entidades não criam componentes React.
- `src/test/tower-game.test.ts` verifica economia, disparos, habilidades, limites, chefes, energia, progressão e reprodutibilidade.

## Arte da interface

As 34 ilustrações originais em `src/game/paintings/` foram geradas com o gerador de imagens integrado e exportadas em WebP. O componente Painting associa as cenas aos comandos, melhorias, módulos e recursos. Os rótulos e valores permanecem em texto acessível, separado da arte.

## Regras da partida

Uma horda normal tem 10 mais a parte inteira de 1,65 vezes o número da horda. Há elite a cada 10, chefe a cada 25 e colosso a cada 100. Nos múltiplos de 50 também surge a elite. O colosso substitui o chefe daquele marco. Os chefes mudam de fase ao cruzar 68% e 36% de vida.

Cada abate concede 15 créditos. Eliminar um inimigo de grande porte rende 6 de liga. Nos demais abates, cada terceiro abate total rende 1 de liga. A passagem para uma nova horda concede mais 25 créditos e 5 de liga. A torre dispõe de quatro plataformas, 10 módulos de ataque e três de suporte, além do núcleo. Ao superaquecer, o módulo interrompe o funcionamento por três segundos.

| Combinação | Efeito na batalha |
| --- | --- |
| Tesla e criocristal | Congela e desacelera perto de cada salto |
| Incinerador e gravidade | Causa dano no poço de atração |
| Laser e criocristal | Divide o feixe para um segundo alvo |
| Drones e Tesla | Salta para outro inimigo ao atingir o primeiro |
| Artilharia e incinerador | Deixa uma área em chamas após o impacto |

## Verificação e limites

O teste de carga local com 300 tanques por 240 passos mediu aproximadamente 0,4 ms por passo de simulação no Node.js. Essa medição exclui a GPU e a interface. Os ensaios de navegador usaram Chromium com renderização por software, inclusive em janela de 390 × 844, e uma execução com WebGL desativado. O desempenho em aparelhos reais e dentro do Telegram requer validação própria.

Esta versão cobre o combate e a evolução da partida em um bioma. O estado local não é confiável para compras ou placares. Veja o escopo restante em [roadmap.md](roadmap.md).
