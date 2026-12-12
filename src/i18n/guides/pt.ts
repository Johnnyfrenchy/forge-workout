import type { Guide, GuideId } from './index'

// Fichas de exercício pt-PT: [músculos, execução, pontos-chave, erros a evitar].
export const ptGuides: Record<GuideId, Guide> = {
  // ── Peito ──────────────────────────────────────────────────────────────────
  bb_bench: ['Peitorais, tríceps, deltoides anteriores', 'Deitado, olhos por baixo da barra, pés no chão. Desce a barra com controlo até à parte baixa do peito e empurra para cima e ligeiramente para trás.', 'Omoplatas juntas e em baixo, ligeiro arco nas costas, pulsos por cima dos cotovelos.', 'Fazer ressaltar a barra no peito, levantar o rabo do banco, cotovelos abertos a 90°.'],
  chest_press_m: ['Peitorais, tríceps, deltoides anteriores', 'Ajusta o banco para as pegas ficarem a meio do peito. Empurra até os braços estarem quase esticados e volta devagar.', 'Costas e omoplatas encostadas, cotovelos a cerca de 45° do tronco.', 'Bloquear os cotovelos, deixar os pesos bater, encolher os ombros.'],
  db_bench: ['Peitorais, tríceps, deltoides anteriores', 'Deitado no banco, halteres por cima dos ombros. Desce abrindo ligeiramente até sentir o peito esticar e empurra juntando os halteres.', 'Omoplatas juntas, antebraços na vertical, amplitude completa.', 'Descer tanto que perdes os ombros, bater os halteres em cima.'],
  incl_db: ['Parte superior do peito, deltoides anteriores, tríceps', 'Banco inclinado a 30-45°. Desce os halteres até à parte alta do peito e empurra por cima dos olhos.', 'Inclinação moderada, omoplatas juntas, cotovelos ligeiramente abaixo dos pulsos.', 'Banco demasiado inclinado (passa a ser press de ombros), costas a descolar.'],
  dip: ['Parte baixa do peito, tríceps, deltoides anteriores', 'Nas paralelas, braços esticados. Desce com o tronco inclinado para a frente até os ombros ficarem à altura dos cotovelos e sobe.', 'Tronco inclinado para trabalhar o peito, ombros em baixo, descida controlada.', 'Descer demasiado se os ombros puxam, deixar-se cair, encolher os ombros.'],
  cable_fly: ['Peitorais', 'Polias à altura dos ombros, um passo em frente. Junta as mãos à frente do peito num arco, cotovelos ligeiramente fletidos, e abre devagar.', 'Ângulo dos cotovelos fixo, contrai o peito no fim do movimento.', 'Dobrar os braços (passa a ser um press), ir demasiado para trás.'],
  pec_deck: ['Peitorais', 'Sentado, costas no encosto, antebraços ou mãos nas pegas. Junta-as à tua frente, segura 1 s e abre com controlo.', 'Pegas à altura do peito, omoplatas encostadas.', 'Ombros a ir para a frente, abrir de repente no fim da série.'],

  // ── Costas ─────────────────────────────────────────────────────────────────
  pullup: ['Grande dorsal, bíceps, romboides', 'Suspenso com pega larga, peso no cinto. Puxa o peito até à barra baixando os cotovelos e desce até aos braços esticados.', 'Começa por baixar os ombros, queixo acima da barra, core contraído.', 'Balançar, meia amplitude, esticar o pescoço para passar o queixo.'],
  bb_row: ['Grande dorsal, romboides, trapézio, lombares', 'Tronco inclinado a 30-45°, costas direitas, barra com os braços esticados. Puxa a barra até ao umbigo juntando as omoplatas e desce devagar.', 'Costas neutras e fixas, joelhos soltos, cotovelos junto ao corpo.', 'Endireitar o tronco para fazer batota, arredondar as costas, puxar só com os braços.'],
  tbar_row: ['Grande dorsal, romboides, trapézio', 'Inclinado sobre a barra, peito no apoio se a máquina tiver. Puxa as pegas até à barriga, junta as omoplatas e solta devagar.', 'Costas direitas, ombros longe das orelhas, pausa curta em cima.', 'Arredondar as costas, dar impulso com as pernas.'],
  lat_pull: ['Grande dorsal, bíceps, romboides', 'Sentado, coxas presas, pega um pouco mais larga que os ombros. Puxa a barra até à parte alta do peito e sobe até aos braços esticados.', 'Peito para fora, tronco ligeiramente para trás, pensa em puxar com os cotovelos.', 'Puxar atrás da nuca, balançar para trás, deixar a barra subir sem controlo.'],
  cable_row: ['Grande dorsal, romboides, bíceps', 'Sentado, pés apoiados, costas direitas. Puxa a pega até à barriga juntando as omoplatas e estica os braços deixando os ombros avançar um pouco.', 'Tronco quase fixo, cotovelos junto ao corpo, peito alto.', 'Balançar o tronco, arredondar as costas, encolher os ombros.'],
  face_pull: ['Deltoides posteriores, trapézio médio, coifa dos rotadores', 'Polia alta, corda. Puxa em direção à cara afastando as mãos e subindo os cotovelos, termina com os punhos junto às orelhas.', 'Cotovelos altos, rotação externa no fim, carga leve.', 'Carga demasiado pesada, inclinar-se para trás para puxar com o corpo.'],
  pullover: ['Grande dorsal, redondo maior', 'Polia alta, braços quase esticados. Leva a barra ou a corda até às coxas num arco e sobe devagar.', 'Cotovelos ligeiramente fletidos e fixos, tronco um pouco inclinado, core contraído.', 'Dobrar os braços (passa a ser tríceps), arquear a lombar.'],

  // ── Ombros ─────────────────────────────────────────────────────────────────
  ohp: ['Deltoides anteriores e médios, tríceps', 'De pé, barra na parte alta do peito. Empurra na vertical recuando a cabeça e passa a cabeça por baixo da barra no fim.', 'Glúteos e abdominais contraídos, antebraços na vertical, barra por cima do meio do pé.', 'Arquear a lombar, empurrar a barra para a frente, ajudar com as pernas.'],
  db_ohp: ['Deltoides anteriores e médios, tríceps', 'Sentado, encosto direito, halteres à altura das orelhas. Empurra por cima da cabeça sem bater e desce com controlo.', 'Costas no encosto, cotovelos ligeiramente à frente do tronco.', 'Arquear muito, descer pouco, bloquear de repente.'],
  lat_raise: ['Deltoides médios', 'De pé, halteres ao lado do corpo. Sobe os braços para os lados até à altura dos ombros, cotovelos soltos, e desce devagar.', 'Lidera com os cotovelos, tronco ligeiramente inclinado, carga leve.', 'Encolher os ombros, balançar o corpo, subir acima da horizontal.'],
  cable_lat: ['Deltoides médios', 'Polia baixa, pega na mão oposta. Sobe o braço para o lado até à horizontal e desce devagar.', 'Tensão constante, ombro em baixo, cotovelo ligeiramente fletido.', 'Puxar com o trapézio, rodar o tronco.'],
  rear_delt: ['Deltoides posteriores, romboides', 'Tronco quase na horizontal, halteres por baixo do peito. Abre os braços para os lados, cotovelos soltos, e desce com controlo.', 'Pensa em abrir, não em puxar; polegares ligeiramente para baixo.', 'Juntar as omoplatas ao máximo (passa a ser remada), endireitar-se.'],

  // ── Tríceps ────────────────────────────────────────────────────────────────
  close_bench: ['Tríceps, peitorais, deltoides anteriores', 'Como um supino, mãos à largura dos ombros. Desce até à parte baixa do peito, cotovelos junto ao corpo, e empurra.', 'Cotovelos fechados, pulsos direitos, controlo em baixo.', 'Pega demasiado fechada (pulsos), cotovelos a abrir.'],
  skull: ['Tríceps', 'Deitado, barra por cima da testa, braços ligeiramente inclinados para trás. Dobra os cotovelos para levar a barra à testa ou atrás da cabeça e estica.', 'Cotovelos fixos e fechados, só o antebraço se mexe.', 'Cotovelos a abrir, transformar em supino, descer depressa demais.'],
  tri_push: ['Tríceps', 'Polia alta, cotovelos colados ao corpo. Empurra a barra ou a corda para baixo até aos braços esticados e sobe até 90°.', 'Cotovelos imóveis, tronco ligeiramente inclinado, abre a corda em baixo.', 'Cotovelos a avançar, usar o peso do corpo, ombros a subir.'],
  overhead_ext: ['Tríceps (porção longa)', 'Um halter seguro com as duas mãos por cima da cabeça. Desce atrás da cabeça dobrando os cotovelos e estica os braços.', 'Cotovelos virados para cima, core contraído para não arquear.', 'Cotovelos a abrir, arquear as costas, amplitude curta.'],

  // ── Bíceps ─────────────────────────────────────────────────────────────────
  bb_curl: ['Bíceps, braquial', 'De pé, pega em supinação, braços esticados. Dobra os cotovelos para subir a barra até aos ombros e desce devagar.', 'Cotovelos colados ao corpo, pulsos neutros, descida completa.', 'Balançar o tronco, avançar os cotovelos, meia amplitude.'],
  incl_curl: ['Bíceps (porção longa)', 'Sentado num banco inclinado a 45-60°, braços pendurados. Sobe os halteres em supinação sem avançar os cotovelos e desce até esticar.', 'Braços na vertical o tempo todo, cabeça e costas no encosto.', 'Ombros a ir para a frente, carga pesada que encurta a amplitude.'],
  hammer: ['Braquial, braquiorradial, bíceps', 'De pé, halteres em pega neutra (polegares para cima). Sobe até aos ombros e desce com controlo.', 'Cotovelos fixos, pulsos alinhados, alternado ou em simultâneo.', 'Balançar, rodar os pulsos, subir os cotovelos.'],
  cable_curl: ['Bíceps', 'Polia baixa, barra ou corda. Dobra os cotovelos até cima, contrai e desce devagar.', 'Tensão constante, cotovelos colados, tronco fixo.', 'Recuar o tronco, deixar o cabo puxar os braços de repente.'],

  // ── Quadríceps ─────────────────────────────────────────────────────────────
  bb_squat: ['Quadríceps, glúteos, adutores, lombares', 'Barra nos trapézios, pés à largura dos ombros. Desce com os joelhos alinhados com os pés até às coxas paralelas ou mais abaixo e sobe.', 'Inspira e contrai o core antes de descer, peso no meio do pé, costas neutras.', 'Joelhos para dentro, calcanhares a levantar, costas a arredondar em baixo.'],
  front_sq: ['Quadríceps, glúteos, parte alta das costas', 'Barra à frente dos ombros, cotovelos altos. Desce com o tronco direito e sobe mantendo os cotovelos levantados.', 'Cotovelos altos, tronco vertical, joelhos para a frente.', 'Cotovelos a cair, tronco a inclinar, calcanhares a levantar.'],
  hack_sq: ['Quadríceps, glúteos', 'Costas no encosto, pés a meio da plataforma. Desce o mais possível com controlo e empurra com o pé todo.', 'Costas e anca encostadas, joelhos alinhados com os pés.', 'Descolar a anca em baixo, bloquear os joelhos, meia amplitude.'],
  leg_press: ['Quadríceps, glúteos', 'Pés à largura dos ombros na plataforma. Desce até cerca de 90° nos joelhos e empurra sem bloquear.', 'Lombar encostada, joelhos alinhados com os pés.', 'Descer até a bacia enrolar, bloquear os joelhos, empurrar com as mãos.'],
  lunge: ['Quadríceps, glúteos', 'Halteres nas mãos, passo largo em frente, desce até o joelho de trás quase tocar no chão, empurra com a perna da frente e continua.', 'Tronco direito, joelho da frente alinhado com o pé, passo suficientemente longo.', 'Passo curto, joelho para dentro, cair sobre a perna da frente.'],
  leg_ext: ['Quadríceps', 'Sentado, rolo na parte baixa das canelas. Estica as pernas, segura 1 s em cima e desce devagar.', 'Joelho alinhado com o eixo da máquina, costas apoiadas, mãos nas pegas.', 'Dar balanço, deixar cair o peso, levantar o rabo.'],

  // ── Isquiotibiais ──────────────────────────────────────────────────────────
  rdl: ['Isquiotibiais, glúteos, lombares', 'De pé, barra na mão, joelhos ligeiramente fletidos. Leva a anca para trás deslizando a barra pelas coxas até esticar e sobe empurrando a anca.', 'Costas direitas, barra colada às pernas, joelhos quase fixos.', 'Arredondar as costas, dobrar demasiado os joelhos (agachamento), barra longe das pernas.'],
  sl_rdl: ['Isquiotibiais, glúteos, estabilizadores da anca', 'Numa perna, halter na mão oposta. Inclina o tronco para a frente esticando a perna livre para trás e volta.', 'Bacia virada para a frente, costas direitas, joelho de apoio solto.', 'Bacia a abrir, costas redondas, ir depressa.'],
  leg_curl: ['Isquiotibiais', 'Deitado de barriga para baixo, rolo acima dos calcanhares. Dobra as pernas em direção aos glúteos e desce devagar.', 'Bacia colada ao banco, descida controlada.', 'Levantar a anca, dar esticões.'],
  seat_curl: ['Isquiotibiais', 'Sentado, coxas presas, rolo por baixo dos gémeos. Leva os calcanhares para baixo do banco e volta com controlo.', 'Tronco ligeiramente inclinado para a frente para esticar melhor, coxas fixas.', 'Voltar depressa, reduzir a amplitude.'],

  // ── Glúteos ────────────────────────────────────────────────────────────────
  hip_thrust: ['Glúteos, isquiotibiais', 'Parte alta das costas num banco, barra sobre a anca. Sobe a anca até o tronco ficar na horizontal, contrai 1 s e desce.', 'Queixo recolhido, canelas na vertical em cima, bacia em retroversão.', 'Arquear a lombar em vez de estender a anca, empurrar com as pontas dos pés.'],
  bulg_sq: ['Glúteos, quadríceps', 'Pé de trás num banco, halteres nas mãos. Desce na vertical até a coxa da frente ficar paralela e sobe empurrando com o calcanhar da frente.', 'Tronco ligeiramente inclinado para mais glúteos, joelho da frente estável.', 'Pé da frente demasiado perto do banco, joelho para dentro, perder o equilíbrio.'],
  cable_kick: ['Glúteo máximo', 'Tornozelo preso à polia baixa, mãos na máquina. Leva a perna para trás estendendo a anca e volta devagar.', 'Bacia fixa, core contraído, movimento curto e controlado.', 'Arquear para subir mais, rodar a bacia.'],
  abd_mach: ['Glúteo médio', 'Sentado, almofadas por fora dos joelhos. Afasta as pernas, segura 1 s e volta devagar.', 'Costas apoiadas ou tronco ligeiramente inclinado, movimento controlado.', 'Deixar os pesos bater, usar balanço.'],

  // ── Gémeos ─────────────────────────────────────────────────────────────────
  stand_calf: ['Gémeos (gastrocnémios)', 'De pé, ponta dos pés num degrau, pernas esticadas. Sobe em pontas, segura 1 s e desce os calcanhares para esticar.', 'Amplitude completa, pausa em cima e em baixo.', 'Fazer ressaltos, dobrar os joelhos, meia amplitude.'],
  seat_calf: ['Gémeos (solear)', 'Sentado, joelhos a 90° por baixo da almofada. Sobe os calcanhares ao máximo e desce devagar até esticar.', 'Pausa em baixo, empurra com o dedo grande.', 'Fazer ressaltos, ir depressa, amplitude curta.'],

  // ── Core ───────────────────────────────────────────────────────────────────
  plank: ['Core profundo, reto abdominal, ombros', 'Apoiado nos antebraços e nas pontas dos pés. Mantém o corpo alinhado da cabeça aos calcanhares e respira com calma.', 'Glúteos e abdominais contraídos, cotovelos por baixo dos ombros, olhar para o chão.', 'Rabo demasiado alto, lombar a afundar, prender a respiração.'],
  hang_leg: ['Reto abdominal (parte baixa), flexores da anca', 'Suspenso na barra, sobe as pernas ou os joelhos à tua frente enrolando a bacia e desce sem balançar.', 'Enrola a bacia para cima, ombros ativos, descida lenta.', 'Balançar, subir as pernas sem enrolar a bacia.'],
  ab_wheel: ['Abdominais, grande dorsal', 'De joelhos, mãos na roda. Rola para a frente com as costas direitas o mais longe possível e volta contraindo os abdominais.', 'Bacia em retroversão, braços esticados, amplitude progressiva.', 'Afundar a lombar, ir longe demais cedo demais.'],
  cable_crunch: ['Reto abdominal', 'De joelhos virado para a polia alta, corda atrás da cabeça. Enrola o tronco para o chão aproximando as costelas da bacia e sobe devagar.', 'Anca fixa, mexe a coluna vértebra a vértebra.', 'Puxar com os braços, sentar-se nos calcanhares, mexer a anca.'],
  dead_bug: ['Core profundo', 'De costas, braços para o teto, joelhos a 90°. Estica um braço e a perna oposta para o chão, volta e alterna.', 'Lombar colada ao chão, expira ao esticar, devagar.', 'Costas a descolar, ir depressa.'],
  pallof: ['Oblíquos, core profundo', 'De lado para a polia, pega junto ao peito. Estica os braços à frente sem deixar o tronco rodar, segura 1-2 s e volta.', 'Bacia e ombros virados para a frente, glúteos contraídos.', 'Deixar o tronco rodar, inclinar-se para a polia.'],
  side_plank: ['Oblíquos, glúteo médio', 'De lado, apoiado no antebraço e na lateral do pé. Sobe a anca para alinhar o corpo e segura.', 'Cotovelo por baixo do ombro, anca alta, corpo direito.', 'Anca a cair, tronco a inclinar para a frente.'],
  russian_t: ['Oblíquos, reto abdominal', 'Sentado, tronco inclinado para trás, pés no chão ou levantados. Roda o tronco de um lado para o outro levando as mãos ao chão.', 'Costas direitas, roda o tronco (não só os braços).', 'Costas redondas, mexer só os braços, ir depressa.'],
  bird_dog: ['Lombares, glúteos, core profundo', 'De quatro apoios. Estica um braço à frente e a perna oposta atrás, segura 1-2 s, volta e alterna.', 'Costas direitas, bacia imóvel, olhar para o chão.', 'Arquear, subir demasiado a perna, rodar a bacia.'],

  // ── Casa: peito ────────────────────────────────────────────────────────────
  h_knee_pushup: ['Peitorais, tríceps, deltoides anteriores', 'Apoiado nas mãos e nos joelhos. Desce o peito em direção ao chão e empurra até aos braços esticados.', 'Corpo alinhado dos joelhos à cabeça, cotovelos a 45°.', 'Rabo no ar, cotovelos a 90°, meia amplitude.'],
  h_pushup: ['Peitorais, tríceps, deltoides anteriores', 'Mãos um pouco mais afastadas que os ombros, corpo contraído. Desce o peito até perto do chão e empurra.', 'Corpo em prancha, cotovelos a 45°, peito quase a tocar.', 'Anca a cair, cabeça para a frente, cotovelos abertos.'],
  h_decl_pushup: ['Parte superior do peito, deltoides anteriores, tríceps', 'Pés elevados numa cadeira ou banco. Desce o peito em direção ao chão e empurra.', 'Core bem contraído, mãos por baixo dos ombros.', 'Lombar a afundar, amplitude curta.'],
  h_archer: ['Peitorais, tríceps, deltoides anteriores', 'Mãos muito afastadas. Desce em direção a uma mão mantendo o outro braço esticado, sobe e alterna.', 'O braço esticado é só apoio, corpo contraído. Reps contadas por lado.', 'Rodar o tronco, dobrar o braço de apoio.'],
  h_db_floor: ['Peitorais, tríceps', 'Deitado no chão, halteres por cima dos ombros. Desce até os cotovelos tocarem no chão e empurra.', 'Cotovelos a 45°, pausa de um segundo no chão.', 'Ressaltar nos cotovelos, abrir a 90°.'],
  h_db_fly: ['Peitorais', 'Deitado no banco, halteres por cima do peito. Abre os braços num arco, cotovelos soltos, até esticar e volta a fechar.', 'Ângulo dos cotovelos fixo, carga leve.', 'Descer demasiado, dobrar os braços como num press.'],
  h_band_fly: ['Peitorais', 'Elástico preso atrás de ti à altura dos ombros. Junta as mãos à frente do peito num arco e volta devagar.', 'Cotovelos ligeiramente fletidos, tronco fixo.', 'Dobrar os braços, deixar o elástico puxar-te para trás.'],

  // ── Casa: costas ───────────────────────────────────────────────────────────
  h_neg_pullup: ['Grande dorsal, bíceps', 'Chega ao topo da barra (salto ou cadeira), queixo por cima. Desce o mais lentamente possível até aos braços esticados.', 'Descida de 3 a 5 s, ombros ativos até ao fim.', 'Deixar-se cair, relaxar os ombros em baixo.'],
  h_inv_row: ['Grande dorsal, romboides, bíceps', 'Deitado debaixo de uma mesa sólida, mãos na borda. Puxa o peito até à mesa com o corpo direito e desce.', 'Corpo contraído, junta as omoplatas em cima.', 'Anca a cair, mesa instável.'],
  h_chinup: ['Grande dorsal, bíceps', 'Suspenso em supinação, mãos à largura dos ombros. Puxa até o queixo passar a barra e desce até aos braços esticados.', 'Ombros em baixo no início, core contraído, amplitude completa.', 'Balançar, meias repetições.'],
  h_db_row: ['Grande dorsal, romboides', 'Mão e joelho num apoio, halter na outra mão. Puxa o halter até à anca e desce a esticar.', 'Costas direitas, cotovelo junto ao corpo, puxa em direção à anca.', 'Rodar o tronco, puxar com o bíceps.'],
  h_band_pull: ['Grande dorsal, bíceps', 'Elástico preso em cima. Puxa as mãos até à parte alta do peito baixando os cotovelos e volta devagar.', 'Peito para fora, ombros em baixo.', 'Puxar só com os braços, soltar de repente.'],
  h_band_row: ['Grande dorsal, romboides', 'Sentado com as pernas esticadas, elástico à volta dos pés. Puxa até à barriga juntando as omoplatas e volta devagar.', 'Costas direitas, cotovelos junto ao corpo.', 'Inclinar-se para trás, arredondar as costas.'],
  h_db_pullover: ['Grande dorsal, peitorais', 'Deitado no banco, um halter com as duas mãos por cima do peito. Desce atrás da cabeça com os braços quase esticados e volta.', 'Cotovelos ligeiramente fletidos e fixos, costelas em baixo.', 'Arquear, dobrar os braços, descer demasiado.'],
  h_band_apart: ['Deltoides posteriores, romboides', 'Braços esticados à frente, elástico nas mãos. Afasta os braços até o elástico tocar no peito e volta devagar.', 'Ombros em baixo, braços esticados, junta as omoplatas.', 'Encolher os ombros, dobrar os cotovelos.'],
  h_superman: ['Lombares, glúteos', 'Deitado de barriga para baixo, braços à frente. Levanta braços, peito e pernas, segura 1-2 s e desce.', 'Olhar para o chão, movimento controlado.', 'Levantar a cabeça, dar esticões.'],

  // ── Casa: ombros ───────────────────────────────────────────────────────────
  h_pike_pushup: ['Deltoides anteriores, tríceps', 'Em V invertido, rabo alto. Desce a cabeça em direção ao chão à frente das mãos e empurra.', 'Anca alta, a cabeça vai para a frente das mãos.', 'Anca a descer (passa a ser flexão), cotovelos abertos.'],
  h_db_ohp_stand: ['Deltoides anteriores e médios, tríceps', 'De pé, halteres à altura dos ombros. Empurra por cima da cabeça e desce com controlo.', 'Glúteos e abdominais contraídos, sem arquear.', 'Arquear, ajudar com as pernas.'],
  h_band_ohp: ['Deltoides, tríceps', 'De pé sobre o elástico, pegas nos ombros. Empurra por cima da cabeça e desce devagar.', 'Core contraído, pulsos por cima dos cotovelos.', 'Arquear, soltar de repente.'],
  h_band_lat: ['Deltoides médios', 'De pé sobre o elástico, mãos ao lado do corpo. Sobe os braços para os lados até à horizontal e desce devagar.', 'Cotovelos ligeiramente fletidos, ombros em baixo.', 'Encolher os ombros, balançar.'],
  h_band_face: ['Deltoides posteriores, coifa dos rotadores', 'Elástico preso à altura da cara. Puxa em direção à cara afastando as mãos, cotovelos altos.', 'Rotação externa no fim, regresso controlado.', 'Cotovelos baixos, inclinar-se para trás.'],

  // ── Casa: tríceps ──────────────────────────────────────────────────────────
  h_diamond: ['Tríceps, peitorais', 'Flexão com as mãos juntas por baixo do peito, polegares e indicadores a formar um losango. Desce e empurra.', 'Cotovelos junto ao corpo, corpo contraído.', 'Cotovelos abertos, anca a cair.'],
  h_bench_dip: ['Tríceps, deltoides anteriores', 'Mãos na borda de um banco atrás de ti, pernas à frente. Desce dobrando os cotovelos até 90° e sobe.', 'Costas perto do banco, ombros em baixo.', 'Descer demasiado, ombros a rolar para a frente.'],
  h_band_push: ['Tríceps', 'Elástico preso em cima. Cotovelos colados, empurra para baixo até aos braços esticados e sobe devagar.', 'Cotovelos imóveis.', 'Cotovelos a avançar, apoiar-se no elástico.'],
  h_db_kick: ['Tríceps', 'Tronco inclinado, braço colado ao corpo, cotovelo a 90°. Estica o antebraço para trás e volta.', 'Braço fixo paralelo ao chão, pausa em extensão.', 'Balançar o braço, cotovelo a descer.'],

  // ── Casa: bíceps ───────────────────────────────────────────────────────────
  h_db_curl: ['Bíceps', 'De pé, halteres em supinação. Sobe até aos ombros e desce devagar.', 'Cotovelos fixos, descida completa.', 'Balançar, avançar os cotovelos.'],
  h_band_curl: ['Bíceps', 'De pé sobre o elástico, palmas para a frente. Dobra os cotovelos e desce devagar.', 'Cotovelos colados, regresso controlado.', 'Soltar de repente, recuar o tronco.'],
  h_conc_curl: ['Bíceps', 'Sentado, cotovelo contra a parte interior da coxa. Sobe o halter até ao ombro e desce até ao braço esticado.', 'Braço imóvel, pausa em cima.', 'Mexer o tronco, meia amplitude.'],

  // ── Casa: quadríceps ───────────────────────────────────────────────────────
  h_goblet: ['Quadríceps, glúteos', 'Halter seguro contra o peito. Desce entre os joelhos com o tronco direito e sobe.', 'Cotovelos por dentro dos joelhos em baixo, calcanhares no chão.', 'Costas redondas, joelhos para dentro.'],
  h_kb_goblet: ['Quadríceps, glúteos', 'Kettlebell segura pelas pegas contra o peito. Desce o mais possível com o tronco direito e sobe.', 'Calcanhares no chão, joelhos alinhados com os pés.', 'Tronco a inclinar, calcanhares a levantar.'],
  h_bw_split: ['Quadríceps, glúteos', 'Em afundo, pés afastados à frente e atrás. Desce na vertical até o joelho de trás quase tocar no chão e sobe.', 'Tronco direito, peso na perna da frente.', 'Joelho da frente para dentro, passo curto.'],
  h_step_up: ['Quadríceps, glúteos', 'Um pé num degrau ou cadeira estável. Sobe empurrando com a perna de cima e desce com controlo.', 'Empurra com o calcanhar do pé de cima, sem impulso da perna de baixo.', 'Saltar com a perna de baixo, apoio instável.'],
  h_bw_bulgarian: ['Quadríceps, glúteos', 'Pé de trás numa cadeira ou sofá. Desce até a coxa da frente ficar paralela e sobe.', 'Joelho da frente estável, descida controlada.', 'Pé da frente demasiado perto, perder o equilíbrio.'],
  h_tempo_squat: ['Quadríceps, glúteos', 'Agachamento com o peso do corpo: desce em 3-4 s, pausa em baixo e sobe.', 'Ritmo lento e constante, calcanhares no chão, braços à frente.', 'Acelerar, meia amplitude.'],

  // ── Casa: isquiotibiais ────────────────────────────────────────────────────
  h_db_rdl: ['Isquiotibiais, glúteos', 'Halteres à frente das coxas, joelhos soltos. Leva a anca para trás deslizando os halteres pelas pernas e sobe.', 'Costas direitas, halteres junto às pernas.', 'Arredondar as costas, dobrar demasiado os joelhos.'],
  h_band_rdl: ['Isquiotibiais, glúteos', 'De pé sobre o elástico, mãos à frente das coxas. Inclina o tronco levando a anca para trás e sobe contraindo os glúteos.', 'Costas direitas, movimento a partir da anca.', 'Costas redondas, puxar com os braços.'],
  h_kb_swing: ['Glúteos, isquiotibiais, lombares', 'Kettlebell entre as pernas, anca para trás. Projeta a anca para a frente para levar a kettlebell à altura do peito e deixa-a descer.', 'É um impulso de anca, não um agachamento nem uma elevação de braços; core contraído em cima.', 'Levantar com os braços, costas redondas, arquear em cima.'],
  h_sl_rdl_bw: ['Isquiotibiais, glúteos, equilíbrio', 'Numa perna, inclina o tronco para a frente esticando a outra perna para trás e volta.', 'Bacia virada para a frente, costas direitas.', 'Bacia a abrir, costas redondas.'],
  h_nordic: ['Isquiotibiais', 'De joelhos, tornozelos presos. Desce o tronco em direção ao chão o mais lentamente possível, ampara-te com as mãos e volta a subir com ajuda.', 'Corpo direito dos joelhos à cabeça, descida o mais lenta possível.', 'Dobrar a anca, deixar-se cair.'],
  h_slider_curl: ['Isquiotibiais, glúteos', 'De costas, calcanhares em toalhas ou discos deslizantes, anca levantada. Estica as pernas a deslizar e volta a trazer os calcanhares.', 'Anca alta o tempo todo.', 'Anca a cair, ir depressa.'],

  // ── Casa: glúteos ──────────────────────────────────────────────────────────
  h_db_thrust: ['Glúteos, isquiotibiais', 'Parte alta das costas num sofá ou banco, halter sobre a anca. Sobe a anca, contrai 1 s e desce.', 'Queixo recolhido, canelas na vertical em cima.', 'Arquear em vez de estender a anca.'],
  h_sl_bridge: ['Glúteos, isquiotibiais', 'De costas, um pé no chão, a outra perna levantada. Sobe a anca empurrando com o calcanhar e desce.', 'Bacia na horizontal, contrai em cima.', 'Bacia a inclinar, empurrar com as pontas dos pés.'],
  h_band_walk: ['Glúteo médio', 'Elástico à volta dos joelhos ou tornozelos, meio agachamento. Dá passos para o lado sem perder a tensão.', 'Joelhos para fora, tronco estável.', 'Juntar os pés, endireitar-se.'],

  // ── Casa: gémeos ───────────────────────────────────────────────────────────
  h_sl_calf: ['Gémeos', 'Numa perna, ponta do pé num degrau, mão na parede. Sobe em pontas e desce o calcanhar.', 'Amplitude completa, pausa em cima.', 'Fazer ressaltos, dobrar o joelho.'],
  h_db_calf: ['Gémeos', 'Halteres nas mãos, pontas dos pés num degrau. Sobe em pontas, segura e desce devagar.', 'Pausa em cima e em baixo.', 'Fazer ressaltos, meia amplitude.'],

  // ── Casa: core ─────────────────────────────────────────────────────────────
  h_hollow: ['Reto abdominal, core profundo', 'De costas, braços por cima da cabeça, pernas esticadas. Levanta ombros e pernas colando a lombar ao chão e segura.', 'Lombar colada ao chão; dobra os joelhos se for preciso.', 'Costas a arquear, prender a respiração.'],
  h_lying_leg: ['Reto abdominal (parte baixa), flexores da anca', 'De costas, mãos debaixo dos glúteos. Sobe as pernas esticadas até à vertical e desce devagar sem tocar no chão.', 'Lombar colada, descida lenta.', 'Costas a arquear, usar balanço.'],
}
