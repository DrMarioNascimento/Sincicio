# Sincício

Simulação para aula: da célula ao organismo.

A página fica em [drmarionascimento.github.io/Sincicio](https://drmarionascimento.github.io/Sincicio/).

Quatro atos na mesma tela:

- **Célula.** Divisão com freio, e ritmo com limiar e período refratário.
- **Tecido.** Acoplamento longitudinal e transversal.
- **Órgão.** Átrio, nodo e ventrículo.
- **Sistemas.** Repouso, ortostatismo e caminhada.

## Leitura, assinatura e volume dos controles

A pasta `leitura/` guarda uma camada que fica fora do pacote gerado (`assets/`):

- `leitura.js` cria o botão **Leitura** (contexto, origem dos autômatos celulares e do Jogo da Vida, o que observar em cada ato, limites do modelo, referências e autoria) e o rodapé com a assinatura.
- `leitura.css` dá volume aos botões e aos controles deslizantes.

As duas são chamadas no `index.html`. Se a página for gerada de novo, mantenha estas duas linhas:

```html
<link rel="stylesheet" href="/Sincicio/leitura/leitura.css?v=20261230c">
<script src="/Sincicio/leitura/leitura.js?v=20261230c" defer></script>
```

O código-fonte está em `src/`, com `package.json` e `vite.config.ts`. A área dos quadradinhos é a grade. Células vizinhas no mesmo estado formam um cluster. O relevo é só desenho: não muda as regras.

## Padrão visual dos simuladores

- Uma cor por variável, a mesma no card, no controle deslizante, na legenda e no gráfico (tabela `COR` em `src/components/game-screen.tsx`).
- Cards de métricas com borda e brilho na cor da variável e altura fixa.
- No zoom 1 a grade inteira cabe na área; o gráfico fica dentro da própria caixa e tem legenda.
- Bloco "Como interpretar" em cada ato.
- Fonte Inter carregada por link no `pages.html`.

Para publicar: `npm install`, `npm run build`, copiar `dist/pages.html` para `index.html` e `dist/assets/` para `assets/`.
