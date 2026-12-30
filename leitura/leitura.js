// Camada de leitura do Sincício: botão Leitura, painel com contexto, origem e
// referências, e rodapé com a assinatura. Fica fora do pacote gerado (assets/).
(() => {
  'use strict';
  if (document.getElementById('sinc-abrir')) return;

  const secoes = [
    ['#1f8a80', 'O que você tem na mão', `
      <p>Cada quadradinho da grade é uma célula. Nenhuma delas enxerga o conjunto: cada uma só olha para as vizinhas e segue poucas regras. Mesmo assim, a grade inteira cresce, para, dispara e conduz.</p>
      <p>O coração funciona assim. As células do miocárdio são ligadas umas às outras por <strong>junções comunicantes</strong> (<em>gap junctions</em>), que deixam o impulso elétrico passar de célula em célula. Por isso o músculo cardíaco se comporta como se fosse uma célula só: um <strong>sincício funcional</strong>. Daí o nome.</p>
      <p>O Sincício sobe quatro degraus: <strong>Célula</strong>, <strong>Tecido</strong>, <strong>Órgão</strong> e <strong>Sistemas</strong>. Em cada um, você muda uma regra e observa o que acontece com o conjunto.</p>`],

    ['#e8a04a', 'O autor e o Jogo da Vida', `
      <p>O Jogo da Vida foi criado pelo matemático inglês John Conway (1937–2020), quando trabalhava na Universidade de Cambridge. Ficou conhecido quando Martin Gardner o apresentou na revista <em>Scientific American</em> (1970).</p>
      <p>O tabuleiro é uma grade de casas. Cada casa está <strong>viva</strong> ou <strong>morta</strong> e olha para as <strong>8 vizinhas</strong> em volta. A cada rodada, todas as casas mudam ao mesmo tempo, seguindo três regras:</p>
      <p class="sinc-tente"><strong>Sobrevive</strong> a casa viva que tem 2 ou 3 vizinhas vivas.<br><strong>Morre</strong> a casa viva com menos de 2 vizinhas (solidão) ou com mais de 3 (aperto).<br><strong>Nasce</strong> uma casa nova onde há exatamente 3 vizinhas vivas.</p>
      <p>É um jogo sem jogador: você só escolhe como a grade começa. Depois, ela anda sozinha. Com essas três regras aparecem figuras que ficam paradas, figuras que piscam e figuras que andam pela grade. Ninguém desenhou essas figuras. Elas <strong>emergem</strong> da repetição da regra.</p>
      <p>Conway chamou o jogo de <em>Life</em> porque o sobe e desce das casas lembra uma população de seres vivos: nasce, cresce, some.</p>`],

    ['#c9b6ff', 'O que é um autômato celular', `
      <p>O Jogo da Vida é o exemplo mais famoso de <strong>autômato celular</strong>. A ideia nasceu com John von Neumann, que queria saber se uma máquina conseguiria fazer cópias de si mesma (anos 1940).</p>
      <p>Todo autômato celular tem cinco peças:</p>
      <p class="sinc-tente"><strong>Casa</strong>: cada quadradinho da grade.<br><strong>Estado</strong>: como a casa está agora (viva ou morta, por exemplo).<br><strong>Vizinhança</strong>: quem a casa enxerga.<br><strong>Regra</strong>: o que a casa faz conforme o estado das vizinhas.<br><strong>Geração</strong>: a rodada em que todas mudam juntas.</p>
      <p>Pense na “ola” do estádio. Cada pessoa é uma casa. O estado é sentada ou em pé. A vizinhança é quem está ao lado. A regra é: “se a pessoa do lado levantou, eu levanto e depois sento”. Ninguém comanda, e a onda dá a volta no estádio.</p>
      <p>Trocando os estados, a vizinhança e a regra, a mesma grade serve para estudar fogo em floresta, trânsito, epidemia, boato e tecido vivo.</p>`],

    ['#ff8f85', 'Do Jogo da Vida ao coração', `
      <p>No coração, essa conversa é ainda mais antiga que o Jogo da Vida. Norbert Wiener e Arturo Rosenblueth descreveram em matemática como o impulso passa por uma rede de elementos excitáveis, pensando no músculo cardíaco (1946).</p>
      <p>Gordon Moe e colegas montaram no computador um átrio feito de pequenas unidades e viram a fibrilação atrial se manter em várias ondinhas que vagam pelo tecido (1964).</p>
      <p>Greenberg e Hastings mostraram que três estados bastam para gerar ondas: <strong>repouso</strong>, <strong>excitado</strong> e <strong>refratário</strong> (1978). O Sincício pertence a essa família de modelos.</p>`],

    ['#f2c94c', 'A adaptação para a fisiologia', `
      <p>O Sincício guarda o esqueleto do Jogo da Vida e troca o recheio. Veja o que ficou e o que mudou.</p>
      <h3 style="--c:#7dcec4">O que ficou igual</h3>
      <p>A grade, a vizinhança, a rodada em que todas mudam juntas (aqui chamada de ciclo) e o principal: nenhuma célula comanda as outras.</p>
      <h3 style="--c:#e8a04a">Os estados</h3>
      <p>No Jogo da Vida a casa está viva ou morta. No ato Célula · Ritmo, a célula está em <strong>repouso</strong>, <strong>excitada</strong> ou <strong>refratária</strong>, como uma célula do miocárdio ao longo do potencial de ação. Na Célula · Divisão, a casa está vazia, tem uma célula que ainda divide (progenitora) ou uma célula que parou.</p>
      <h3 style="--c:#ff8fb3">“Nascer” virou disparar</h3>
      <p>No Jogo da Vida, nasce uma casa com exatamente 3 vizinhas vivas. Aqui, a célula em repouso dispara quando o estímulo das vizinhas excitadas alcança o <strong>limiar</strong>, que você escolhe. É a ideia do limiar de disparo.</p>
      <h3 style="--c:#8fb4c0">“Morrer” virou descansar</h3>
      <p>No Jogo da Vida a casa morre de solidão ou de aperto. Aqui a célula excitada não morre: fica <strong>refratária</strong> por alguns ciclos e volta ao repouso. O Jogo da Vida não tem período refratário. Sem ele, a onda voltaria por onde veio.</p>
      <h3 style="--c:#ff7a70">O que a fisiologia pediu a mais</h3>
      <p><strong>Marca-passo</strong>: uma célula que dispara sozinha, de tempos em tempos. No Jogo da Vida nada começa sozinho.</p>
      <p><strong>Acoplamento</strong>: no ato Tecido, a vizinha da ponta e a vizinha do lado têm pesos diferentes, que você regula, como nas fibras do coração. No Jogo da Vida as 8 vizinhas valem o mesmo.</p>
      <p><strong>Retardo do nodo</strong>: no ato Órgão, uma faixa da grade segura o impulso antes de passar adiante.</p>
      <p><strong>Alças de controle</strong>: no ato Sistemas, simpático, parassimpático e ventilação mudam as regras de fora para dentro, enquanto a grade funciona.</p>
      <h3 style="--c:#c9b6ff">Na Divisão</h3>
      <p>A célula progenitora se divide para uma casa vazia ao lado. Com o freio ligado, ela para quando falta espaço em volta ou quando acaba o seu número de divisões. Com o freio solto, nada a segura.</p>
      <p class="sinc-tente">O que a adaptação significa: cada regra da grade é uma hipótese sobre o corpo. Quando você muda um controle, está testando o que aquela regra faz com o tecido inteiro.</p>`],

    ['#d4534a', 'O que observar em cada ato', `
      <h3 style="--c:#3fb8ac">Célula · Divisão</h3>
      <p>Com o freio ligado, a linhagem se divide enquanto há espaço livre e para quando chega ao limite de divisões. No laboratório acontece algo parecido: células normais em cultura param de se multiplicar quando a placa fica cheia (inibição dependente de densidade) e têm um número limitado de divisões (limite de Hayflick).</p>
      <p class="sinc-tente">Desligue o freio e compare. Crescer sem “ouvir” as vizinhas é uma das marcas das células tumorais.</p>

      <h3 style="--c:#e8a04a">Célula · Ritmo</h3>
      <p>Três ideias mandam aqui. <strong>Limiar</strong>: quanto estímulo das vizinhas é preciso para a célula disparar. <strong>Período refratário</strong>: o tempo em que a célula que acabou de disparar não responde de novo. <strong>Marca-passo</strong>: a célula que dispara sozinha, de tempos em tempos, como fazem as do nodo sinoatrial.</p>
      <p>No coração, quando duas frentes de onda se encontram, cada uma dá de cara com tecido refratário e as duas se apagam. É o período refratário que faz o impulso andar só para a frente.</p>
      <p class="sinc-tente">Use o padrão Dois focos e observe o encontro das ondas na grade.</p>

      <h3 style="--c:#ff8f85">Tecido</h3>
      <p>O impulso anda mais rápido ao longo da fibra do que de lado, porque as junções comunicantes se concentram nas pontas das células, nos discos intercalares. Isso se chama <strong>condução anisotrópica</strong>.</p>
      <p>Quando o acoplamento entre as células cai muito, como em áreas de fibrose ou de isquemia, a condução fica lenta e pode falhar. É o terreno da <strong>reentrada</strong>: a onda dá a volta e excita de novo o tecido por onde já passou, mecanismo de várias taquiarritmias.</p>
      <p class="sinc-tente">Baixe o acoplamento transversal e observe o formato e a velocidade da frente de onda.</p>

      <h3 style="--c:#9ecbff">Órgão</h3>
      <p>O nodo atrioventricular segura o impulso por cerca de um décimo de segundo. Esse atraso dá tempo para o átrio terminar de encher o ventrículo antes de o ventrículo contrair. No eletrocardiograma, ele faz parte do intervalo PR.</p>
      <p class="sinc-tente">Aumente o retardo do nodo. É a lógica do bloqueio atrioventricular: primeiro o impulso demora a passar; depois deixa de passar, e o ventrículo não dispara.</p>

      <h3 style="--c:#c9b6ff">Sistemas</h3>
      <p>Aqui o coração deixa de trabalhar sozinho. O <strong>simpático</strong> acelera o marca-passo e aumenta a força de contração; o <strong>parassimpático</strong> (nervo vago) freia.</p>
      <p>Ao levantar, parte do sangue desce para as pernas, o retorno venoso diminui e a pressão tende a cair. Os barorreceptores percebem a queda e o simpático compensa em poucos segundos. Na caminhada, o músculo pede mais oxigênio: frequência cardíaca e ventilação sobem juntas.</p>
      <p class="sinc-tente">Em cada situação, seu trabalho é manter pressão e oxigênio na faixa.</p>`],

    ['#9eb4bc', 'O que o modelo não é', `
      <p>O Sincício é um modelo didático e qualitativo. O tempo é contado em ciclos, não em milissegundos, e os valores dos controles não são medidas do corpo.</p>
      <p>Uma célula de verdade tem canais iônicos, correntes e um potencial de ação com forma própria. Aqui ela tem poucos estados. O ganho é enxergar o que nasce da vizinhança: propagação, colisão, bloqueio e crescimento.</p>
      <p>Não serve para diagnóstico nem para decisão clínica.</p>`],

    ['#7fd0c8', 'Referências', `
      <ol class="sinc-refs">
        <li>Abercrombie M, Heaysman JEM. Observations on the social behaviour of cells in tissue culture. II. “Monolayering” of fibroblasts. <em>Exp Cell Res</em>. 1954;6(2):293-306.</li>
        <li>Gardner M. Mathematical Games: The fantastic combinations of John Conway’s new solitaire game “life”. <em>Sci Am</em>. 1970;223(4):120-123.</li>
        <li>Greenberg JM, Hastings SP. Spatial patterns for discrete models of diffusion in excitable media. <em>SIAM J Appl Math</em>. 1978;34(3):515-523.</li>
        <li>Hall JE, Hall ME. <em>Guyton and Hall Textbook of Medical Physiology</em>. 14th ed. Philadelphia: Elsevier; 2021.</li>
        <li>Hayflick L, Moorhead PS. The serial cultivation of human diploid cell strains. <em>Exp Cell Res</em>. 1961;25:585-621.</li>
        <li>Moe GK, Rheinboldt WC, Abildskov JA. A computer model of atrial fibrillation. <em>Am Heart J</em>. 1964;67(2):200-220.</li>
        <li>Spach MS, Miller WT 3rd, Geselowitz DB, Barr RC, Kootsey JM, Johnson EA. The discontinuous nature of propagation in normal canine cardiac muscle. Evidence for recurrent discontinuities of intracellular resistance that affect the membrane currents. <em>Circ Res</em>. 1981;48(1):39-54.</li>
        <li>Stoker MGP, Rubin H. Density dependent inhibition of cell growth in culture. <em>Nature</em>. 1967;215:171-172.</li>
        <li>von Neumann J. <em>Theory of Self-Reproducing Automata</em>. Edited and completed by Burks AW. Urbana: University of Illinois Press; 1966.</li>
        <li>Wiener N, Rosenblueth A. The mathematical formulation of the problem of conduction of impulses in a network of connected excitable elements, specifically in cardiac muscle. <em>Arch Inst Cardiol Mex</em>. 1946;16(3):205-265.</li>
      </ol>`],

    ['#e7eef2', 'Autoria', `
      <p><strong>© Prof. Mário César Nascimento, PhD · Fisiologia Interativa</strong></p>
      <p>Simulador didático para o ensino de Fisiologia Humana. As situações são ilustrativas e não substituem orientação profissional.</p>`]
  ];

  const livro = '<img src="/Sincicio/leitura/livro.webp" alt="" width="26" height="26">';

  const abrir = document.createElement('button');
  abrir.type = 'button'; abrir.id = 'sinc-abrir'; abrir.className = 'sinc-btn';
  abrir.setAttribute('aria-haspopup', 'dialog');
  abrir.innerHTML = livro + '<span>Leitura</span>';

  const painel = document.createElement('div');
  painel.id = 'sinc-leitura'; painel.hidden = true;
  painel.innerHTML = `
    <div class="sinc-painel" role="dialog" aria-modal="true" aria-labelledby="sinc-titulo">
      <div class="sinc-topo">
        <h2 id="sinc-titulo" tabindex="-1">Leitura<small>Contexto, origem e referências do Sincício</small></h2>
        <button type="button" class="sinc-btn" data-fechar>Fechar</button>
      </div>
      <div class="sinc-corpo">${secoes.map(([cor, titulo, texto], i) => `
        <details${i === 0 ? ' open' : ''}>
          <summary><span class="sinc-bola" style="--c:${cor}"></span>${titulo}</summary>
          <div class="sinc-texto">${texto}</div>
        </details>`).join('')}
      </div>
      <div class="sinc-pe"><button type="button" class="sinc-btn" data-fechar>Entendi</button></div>
    </div>`;

  const rodape = document.createElement('footer');
  rodape.id = 'sinc-rodape';
  rodape.innerHTML = '<p>Simuladores interativos utilizados nas disciplinas de Fisiologia Humana do Prof. Dr. Mário César Nascimento ©</p>';

  document.body.append(abrir, rodape, painel);

  const raiz = document.getElementById('root');
  const mostra = () => {
    painel.hidden = false;
    if (raiz) raiz.inert = true;
    rodape.inert = true; abrir.inert = true;
    painel.querySelector('.sinc-corpo').scrollTop = 0;
    painel.querySelector('#sinc-titulo').focus({ preventScroll: true });
  };
  const esconde = () => {
    painel.hidden = true;
    if (raiz) raiz.inert = false;
    rodape.inert = false; abrir.inert = false;
    abrir.focus({ preventScroll: true });
  };
  abrir.addEventListener('click', mostra);
  painel.addEventListener('click', e => { if (e.target === painel || e.target.closest('[data-fechar]')) esconde(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !painel.hidden) esconde(); });

  // uma seção aberta por vez: a leitura cabe melhor na tela do celular
  painel.querySelectorAll('details').forEach(d => d.addEventListener('toggle', () => {
    if (!d.open) return;
    painel.querySelectorAll('details[open]').forEach(o => { if (o !== d) o.open = false; });
  }));

  const mede = () => document.documentElement.style.setProperty('--sinc-rodape', rodape.offsetHeight + 'px');
  mede();
  addEventListener('resize', mede);
  if ('ResizeObserver' in window) new ResizeObserver(mede).observe(rodape);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(mede);
})();
