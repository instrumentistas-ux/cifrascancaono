import type {
  ActiveUser,
  Announcement,
  DailyLiturgy,
  MassCelebration,
  ParishTeam,
  PendingUser,
  ProjectorState,
  SiteBranding,
  Song,
} from './types';

export const DEFAULT_LITURGICAL_FUNCTIONS: string[] = [
  'Entrada',
  'Sinal da Cruz',
  'Ato Penitencial',
  'Glória',
  'Entrada da Bíblia',
  'Aclamação',
  'Ofertório',
  'Santo',
  'Amém',
  'Paz',
  'Cordeiro',
  'Comunhão',
  'Pós-comunhão',
  'Final',
  'Padroeiro',
  'Extra',
];

export const INITIAL_SONGS: Song[] = [
  {
    id: 'song-1',
    title: 'Eis-me aqui, Senhor',
    author: 'Pe. Zezinho',
    liturgicalFunction: 'Entrada',
    key: 'G',
    formatLabel: 'cifras acima da letra',
    approved: true,
    lines: [
      {
        chords: 'G               D/F#        Em',
        lyrics: 'Eis-me aqui, Senhor, para fazer',
      },
      {
        chords: 'C               G/B         D',
        lyrics: 'a Tua vontade, para viver no Teu amor.',
      },
      {
        chords: 'G               D/F#        Em',
        lyrics: 'Eis-me aqui, Senhor, para servir',
      },
      {
        chords: 'C               D           G',
        lyrics: 'e caminhar com o Teu povo em comunhão.',
      },
    ],
  },
  {
    id: 'song-2',
    title: 'Senhor, Tende Piedade',
    author: 'Comunidade Shalom',
    liturgicalFunction: 'Ato Penitencial',
    key: 'Em',
    formatLabel: 'cifras acima da letra',
    approved: true,
    lines: [
      {
        chords: 'Em        D           C       B7',
        lyrics: 'Senhor, que viestes salvar os corações arrependidos,',
      },
      {
        chords: 'Am        Em          B7      Em',
        lyrics: 'tende piedade de nós, tende piedade de nós.',
      },
      {
        chords: 'Em        D           C       B7',
        lyrics: 'Ó Cristo, que viestes chamar os pecadores,',
      },
      {
        chords: 'Am        Em          B7      Em',
        lyrics: 'tende piedade de nós, tende piedade de nós.',
      },
    ],
  },
  {
    id: 'song-3',
    title: 'Aleluia, Brilhou a Luz',
    author: 'Ir. Míria T. Kolling',
    liturgicalFunction: 'Aclamação',
    key: 'D',
    formatLabel: 'cifras acima da letra',
    approved: true,
    lines: [
      {
        chords: 'D         A           Bm      G',
        lyrics: 'Aleluia, aleluia, aleluia!',
      },
      {
        chords: 'D         A           G       D',
        lyrics: 'Um dia sagrado brilhou para nós.',
      },
      {
        chords: 'Bm        F#m         G       A',
        lyrics: 'Vinde, ó povos, adorar o Senhor,',
      },
      {
        chords: 'G         A           D',
        lyrics: 'pois hoje uma grande luz desceu sobre a terra.',
      },
    ],
  },
  {
    id: 'song-4',
    title: 'Sabes, Senhor',
    author: 'Liturgia CNBB',
    liturgicalFunction: 'Ofertório',
    key: 'C',
    formatLabel: 'cifras acima da letra',
    approved: true,
    lines: [
      {
        chords: 'C         G/B         Am      F',
        lyrics: 'Sabes, Senhor, o que temos para dar,',
      },
      {
        chords: 'Dm        G           C',
        lyrics: 'é pouco, mas colocamos em Tuas mãos.',
      },
      {
        chords: 'C         G/B         Am      F',
        lyrics: 'Aceita o pão e o vinho neste altar,',
      },
      {
        chords: 'Dm        G           C',
        lyrics: 'transforma a nossa vida em oblação.',
      },
    ],
  },
  {
    id: 'song-5',
    title: 'Pão da Vida',
    author: 'Pe. José Weber',
    liturgicalFunction: 'Comunhão',
    key: 'F',
    formatLabel: 'cifras acima da letra',
    approved: true,
    lines: [
      {
        chords: 'F         C/E         Dm      Bb',
        lyrics: 'Eu sou o Pão da Vida, quem vem a Mim',
      },
      {
        chords: 'Gm        C           F',
        lyrics: 'não terá mais fome e viverá para sempre.',
      },
      {
        chords: 'F         C/E         Dm      Bb',
        lyrics: 'O pão que eu darei é a minha carne',
      },
      {
        chords: 'Gm        C           F',
        lyrics: 'para a vida do mundo em comunhão.',
      },
    ],
  },
  {
    id: 'song-6',
    title: 'Glória a Deus nas Alturas',
    author: 'Eliana Ribeiro',
    liturgicalFunction: 'Glória',
    key: 'D',
    formatLabel: 'cifras acima da letra',
    approved: true,
    lines: [
      {
        chords: 'D             A/C#         Bm',
        lyrics: 'Glória a Deus nas alturas e paz na terra',
      },
      {
        chords: 'G             Em           A',
        lyrics: 'aos homens por Ele amados!',
      },
      {
        chords: 'D             A/C#         Bm',
        lyrics: 'Senhor Deus, Rei dos céus, Deus Pai todo-poderoso,',
      },
      {
        chords: 'G             A            D',
        lyrics: 'nós Vos louvamos, Vos bendizemos, Vos adoramos.',
      },
    ],
  },
  {
    id: 'song-7',
    title: 'Santo é o Senhor',
    author: 'Toca de Assis',
    liturgicalFunction: 'Santo',
    key: 'A',
    formatLabel: 'cifras acima da letra',
    approved: true,
    lines: [
      {
        chords: 'A         E           F#m     D',
        lyrics: 'Santo, Santo, Santo, Senhor Deus do universo.',
      },
      {
        chords: 'A         E           D       E',
        lyrics: 'O céu e a terra proclamam a Vossa glória.',
      },
      {
        chords: 'A         E           F#m     D',
        lyrics: 'Hosana nas alturas, hosana nas alturas!',
      },
    ],
  },
  {
    id: 'song-8',
    title: 'Cordeiro de Deus',
    author: 'Adoração e Vida',
    liturgicalFunction: 'Cordeiro',
    key: 'F',
    formatLabel: 'cifras acima da letra',
    approved: true,
    lines: [
      {
        chords: 'F         C/E         Dm      Bb',
        lyrics: 'Cordeiro de Deus que tirais o pecado do mundo,',
      },
      {
        chords: 'Gm        C           F',
        lyrics: 'tende piedade, tende piedade de nós.',
      },
      {
        chords: 'F         C/E         Dm      Bb',
        lyrics: 'Cordeiro de Deus que tirais o pecado do mundo,',
      },
      {
        chords: 'Gm        C           F',
        lyrics: 'dai-nos a paz, dai-nos a paz.',
      },
    ],
  },
  {
    id: 'song-9',
    title: 'Sacramento da Comunhão',
    author: 'Diácono Nelsinho Corrêa',
    liturgicalFunction: 'Comunhão',
    key: 'D',
    formatLabel: 'cifras acima da letra',
    approved: true,
    lines: [
      {
        chords: 'D         A/C#        Bm      F#m',
        lyrics: 'Senhor, quando te vejo no sacramento da comunhão,',
      },
      {
        chords: 'G         D/F#        Em      A',
        lyrics: 'sinto o céu se abrir e uma luz a me atingir.',
      },
      {
        chords: 'D         A/C#        Bm      F#m',
        lyrics: 'És o meu Senhor, meu Deus e meu tudo,',
      },
      {
        chords: 'G         A           D',
        lyrics: 'presença real neste altar de amor.',
      },
    ],
  },
  {
    id: 'song-10',
    title: 'Ide por Todo o Universo',
    author: 'Pe. Zezinho',
    liturgicalFunction: 'Final',
    key: 'G',
    formatLabel: 'cifras acima da letra',
    approved: true,
    lines: [
      {
        chords: 'G         D           Em      Bm',
        lyrics: 'Ide por todo o universo, a minha Boa Nova anunciar,',
      },
      {
        chords: 'C         G/B         Am      D',
        lyrics: 'que eu estou convosco todos os dias até o fim.',
      },
      {
        chords: 'C         D           G',
        lyrics: 'Ide e levai a minha paz!',
      },
    ],
  },
  {
    id: 'song-11',
    title: 'Santo Antônio, Rogai por Nós',
    author: 'Cantos da Paróquia',
    liturgicalFunction: 'Padroeiro',
    key: 'G',
    formatLabel: 'cifras acima da letra',
    approved: true,
    lines: [
      {
        chords: 'G         C           D       G',
        lyrics: 'Santo Antônio, luzeiro da fé e caridade,',
      },
      {
        chords: 'Em        Am          D       G',
        lyrics: 'rogai por nós, abençoai nossa comunidade.',
      },
    ],
  },
  {
    id: 'song-12',
    title: 'Aleluia, A Minha Alma Abrirei',
    author: 'Comunidade Recado',
    liturgicalFunction: 'Aclamação',
    key: 'C',
    formatLabel: 'cifras acima da letra',
    approved: true,
    lines: [
      {
        chords: 'C         G/B         Am      F',
        lyrics: 'Aleluia, aleluia! A minha alma abrirei.',
      },
      {
        chords: 'C         G/B         F       G       C',
        lyrics: 'Aleluia, aleluia! Cristo é meu Rei!',
      },
    ],
  },
];

export const INITIAL_MASSES: MassCelebration[] = [
  {
    id: 'domingo',
    tabLabel: 'Missa Dominical · Dom 19h00',
    title: 'Missa Dominical · 19h00',
    location: 'Matriz Santo Antônio',
    team: 'Equipe Santa Cecília',
    noticeText:
      'Ensaio geral domingo às 18h00 no salão paroquial. Conferir tons da playlist antes de sair de casa.',
    playlist: [
      { id: 'pl-1', songId: 'song-1', fn: 'Entrada', title: 'Eis-me aqui, Senhor', author: 'Pe. Zezinho', key: 'G' },
      { id: 'pl-2', songId: 'song-2', fn: 'Ato Penitencial', title: 'Senhor, Tende Piedade', author: 'Comunidade Shalom', key: 'Em' },
      { id: 'pl-3', songId: 'song-6', fn: 'Glória', title: 'Glória a Deus nas Alturas', author: 'Eliana Ribeiro', key: 'D' },
      { id: 'pl-4', songId: 'song-12', fn: 'Aclamação', title: 'Aleluia, A Minha Alma Abrirei', author: 'Comunidade Recado', key: 'C' },
      { id: 'pl-5', songId: 'song-4', fn: 'Ofertório', title: 'Sabes, Senhor', author: 'Liturgia CNBB', key: 'G' },
      { id: 'pl-6', songId: 'song-7', fn: 'Santo', title: 'Santo é o Senhor', author: 'Toca de Assis', key: 'A' },
      { id: 'pl-7', songId: 'song-8', fn: 'Cordeiro', title: 'Cordeiro de Deus', author: 'Adoração e Vida', key: 'F' },
      { id: 'pl-8', songId: 'song-9', fn: 'Comunhão', title: 'Sacramento da Comunhão', author: 'Diácono Nelsinho Corrêa', key: 'D' },
      { id: 'pl-9', songId: 'song-10', fn: 'Final', title: 'Ide por Todo o Universo', author: 'Pe. Zezinho', key: 'G' },
    ],
    roster: [
      { id: 'r-1', role: 'Voz principal', name: 'Mariana Oliveira', status: 'Confirmado' },
      { id: 'r-2', role: 'Violão', name: 'Lucas Ferreira', status: 'Confirmado' },
      { id: 'r-3', role: 'Teclado', name: 'Beatriz Santos', status: 'Confirmado' },
      { id: 'r-4', role: 'Salmista', name: 'Ana Paula Costa', status: 'Aguardando' },
      { id: 'r-5', role: 'Projeção Pascom', name: 'Rafael Mendes', status: 'Confirmado' },
    ],
  },
  {
    id: 'sabado',
    tabLabel: 'Missa Vespertina · Sáb 18h00',
    title: 'Missa Vespertina · 18h00',
    location: 'Capela São José',
    team: 'Equipe São Francisco',
    noticeText: 'Passagem de som às 17h15 na Capela São José.',
    playlist: [
      { id: 'pl-s1', songId: 'song-1', fn: 'Entrada', title: 'Eis-me aqui, Senhor', author: 'Pe. Zezinho', key: 'F' },
      { id: 'pl-s2', songId: 'song-2', fn: 'Ato Penitencial', title: 'Senhor, Tende Piedade', author: 'Comunidade Shalom', key: 'Dm' },
      { id: 'pl-s3', songId: 'song-4', fn: 'Ofertório', title: 'Sabes, Senhor', author: 'Liturgia CNBB', key: 'F' },
      { id: 'pl-s4', songId: 'song-7', fn: 'Santo', title: 'Santo é o Senhor', author: 'Toca de Assis', key: 'G' },
      { id: 'pl-s5', songId: 'song-9', fn: 'Comunhão', title: 'Sacramento da Comunhão', author: 'Diácono Nelsinho Corrêa', key: 'C' },
      { id: 'pl-s6', songId: 'song-11', fn: 'Final', title: 'Santo Antônio, Rogai por Nós', author: 'Cantos da Paróquia', key: 'G' },
    ],
    roster: [
      { id: 'rs-1', role: 'Voz e Violão', name: 'Gabriel Rocha', status: 'Confirmado' },
      { id: 'rs-2', role: 'Voz', name: 'Fernanda Alves', status: 'Confirmado' },
      { id: 'rs-3', role: 'Salmista', name: 'Juliana Prado', status: 'Confirmado' },
      { id: 'rs-4', role: 'Projeção Pascom', name: 'Tiago Nunes', status: 'Aguardando' },
    ],
  },
  {
    id: 'adoracao',
    tabLabel: 'Adoração ao Santíssimo · Qui 20h00',
    title: 'Adoração ao Santíssimo · 20h00',
    location: 'Matriz Santo Antônio',
    team: 'Equipe Santa Cecília',
    noticeText: 'Momento orante com silêncio entre os cantos. Projeção em modo suave.',
    playlist: [
      { id: 'pl-a1', fn: 'Entrada', title: 'Tão Sublime Sacramento', author: 'Canto Tradicional', key: 'D' },
      { id: 'pl-a2', songId: 'song-9', fn: 'Extra', title: 'Sacramento da Comunhão', author: 'Diácono Nelsinho Corrêa', key: 'D' },
      { id: 'pl-a3', fn: 'Final', title: 'Bendito, Louvado Seja', author: 'Canto Tradicional', key: 'G' },
    ],
    roster: [
      { id: 'ra-1', role: 'Voz principal', name: 'Mariana Oliveira', status: 'Confirmado' },
      { id: 'ra-2', role: 'Teclado', name: 'Beatriz Santos', status: 'Confirmado' },
      { id: 'ra-3', role: 'Projeção Pascom', name: 'Rafael Mendes', status: 'Confirmado' },
    ],
  },
];

export const LITURGY_BY_DATE: Record<string, DailyLiturgy> = {
  '2026-12-30': {
    date: '2026-12-30',
    dateFormatted: 'Quarta-feira, 30 de Dezembro de 2026',
    liturgicalDay: '6º Dia na Oitava de Natal',
    color: 'Branco',
    source: 'Liturgia Diária · Canção Nova',
    psalmMelodyKey: 'D',
    psalmRef: 'Sl 95(96)',
    psalmRefrain: 'R. Alegrem-se os céus e exulte a terra!',
    guideNote:
      'Para o Salmo 95(96), o refrão fica fixo na 2ª tela enquanto o salmista proclama as estrofes.',
    readings: {
      leitura1: {
        key: 'leitura1',
        tabLabel: '1ª Leitura · 1Jo 2,12-17',
        label: 'Primeira Leitura · 1Jo 2,12-17',
        title: 'Leitura da Primeira Carta de São João',
        blocks: [
          'Filhinhos, eu vos escrevo, porque os vossos pecados foram perdoados pelo seu nome. Pais, eu vos escrevo, porque conheceis aquele que é desde o princípio. Jovens, eu vos escrevo, porque vencestes o Maligno.',
          'Não ameis o mundo nem o que há no mundo. Se alguém ama o mundo, não está nele o amor do Pai. Porque tudo o que há no mundo — a concupiscência da carne, a concupiscência dos olhos e a soberba da vida — não vem do Pai, mas do mundo.',
          'Ora, o mundo passa e a sua concupiscência; mas quem faz a vontade de Deus permanece para sempre. — Palavra do Senhor.',
        ],
      },
      salmo: {
        key: 'salmo',
        tabLabel: 'Salmo · Sl 95(96)',
        label: 'Salmo Responsorial · Sl 95(96)',
        title: 'Alegrem-se os céus e exulte a terra!',
        refrain: 'R. Alegrem-se os céus e exulte a terra!',
        blocks: [
          '1. Dai ao Senhor, ó famílias das nações, dai ao Senhor a glória e o poder, dai ao Senhor a glória do seu nome!',
          '2. Trazei oferendas e entrai nos seus átrios! Adorai o Senhor no esplendor da santidade; trema diante dele a terra inteira!',
          '3. Dizei entre as nações: "O Senhor reina!" Ele firmou o universo para que não vacile, e julga os povos com retidão.',
        ],
      },
      evangelho: {
        key: 'evangelho',
        tabLabel: 'Evangelho · Lc 2,36-40',
        label: 'Evangelho · Lc 2,36-40',
        title: 'Proclamação do Evangelho de Jesus Cristo segundo Lucas',
        blocks: [
          'Naquele tempo, havia uma profetisa, chamada Ana, filha de Fanuel, da tribo de Aser. Era de idade muito avançada; quando jovem, tinha sido casada e vivera sete anos com o marido.',
          'Chegando naquela mesma hora, ela pôs-se a louvar a Deus e a falar do menino a todos os que esperavam a libertação de Jerusalém.',
          'Depois de cumprirem tudo, conforme a Lei do Senhor, voltaram à Galileia, para Nazaré, sua cidade. O menino crescia e tornava-se forte, cheio de sabedoria; e a graça de Deus estava com ele. — Palavra da Salvação.',
        ],
      },
    },
  },
  '2026-12-31': {
    date: '2026-12-31',
    dateFormatted: 'Quinta-feira, 31 de Dezembro de 2026',
    liturgicalDay: '7º Dia na Oitava de Natal · São Silvestre I',
    color: 'Branco',
    source: 'Liturgia Diária · Canção Nova',
    psalmMelodyKey: 'G',
    psalmRef: 'Sl 95(96)',
    psalmRefrain: 'R. Alegrem-se os céus e exulte a terra diante do Senhor!',
    guideNote:
      'Missa de ação de graças de fim de ano. Sugere-se manter o refrão do salmo projetado durante toda a aclamação.',
    readings: {
      leitura1: {
        key: 'leitura1',
        tabLabel: '1ª Leitura · 1Jo 2,18-21',
        label: 'Primeira Leitura · 1Jo 2,18-21',
        title: 'Leitura da Primeira Carta de São João',
        blocks: [
          'Filhinhos, esta é a última hora. Ouvistes dizer que o Anticristo está chegando; pois bem, muitos anticristos já apareceram. Por isso sabemos que chegou a última hora.',
          'Vós, porém, recebestes a unção que vem do Santo, e todos tendes conhecimento. Eu vos escrevi, não porque ignorais a verdade, mas porque a conheceis. — Palavra do Senhor.',
        ],
      },
      salmo: {
        key: 'salmo',
        tabLabel: 'Salmo · Sl 95(96)',
        label: 'Salmo Responsorial · Sl 95(96)',
        title: 'Alegrem-se os céus e exulte a terra!',
        refrain: 'R. Alegrem-se os céus e exulte a terra diante do Senhor!',
        blocks: [
          '1. Cantai ao Senhor Deus um canto novo, cantai ao Senhor Deus, ó terra inteira!',
          '2. Manifestai a sua glória entre as nações, e entre os povos do universo seus prodígios!',
          '3. Pois ele vem, o Senhor, governar a terra inteira; julgará o universo com justiça.',
        ],
      },
      evangelho: {
        key: 'evangelho',
        tabLabel: 'Evangelho · Jo 1,1-18',
        label: 'Evangelho · Jo 1,1-18',
        title: 'Proclamação do Evangelho de Jesus Cristo segundo João',
        blocks: [
          'No princípio era a Palavra, e a Palavra estava com Deus; e a Palavra era Deus. Tudo foi feito por ela, e sem ela nada foi feito.',
          'E a Palavra se fez carne e habitou entre nós. E nós contemplamos a sua glória, glória que recebe do Pai como Filho unigênito, cheio de graça e de verdade. — Palavra da Salvação.',
        ],
      },
    },
  },
  '2027-01-01': {
    date: '2027-01-01',
    dateFormatted: 'Sexta-feira, 1º de Janeiro de 2027',
    liturgicalDay: 'Solenidade de Santa Maria, Mãe de Deus',
    color: 'Branco',
    source: 'Liturgia Diária · Canção Nova',
    psalmMelodyKey: 'C',
    psalmRef: 'Sl 66(67)',
    psalmRefrain: 'R. Que Deus nos dê a sua graça e sua bênção!',
    guideNote:
      'Solenidade de preceito. Iniciar a projeção com a imagem do Dia Mundial da Paz antes da procissão de entrada.',
    readings: {
      leitura1: {
        key: 'leitura1',
        tabLabel: '1ª Leitura · Nm 6,22-27',
        label: 'Primeira Leitura · Nm 6,22-27',
        title: 'Leitura do Livro dos Números',
        blocks: [
          'O Senhor falou a Moisés, dizendo: "Dize a Aarão e a seus filhos: Assim abençoareis os filhos de Israel: O Senhor te abençoe e te guarde!"',
          'O Senhor faça brilhar sobre ti a sua face e se compadeça de ti! O Senhor volte para ti o seu rosto e te dê a paz! — Palavra do Senhor.',
        ],
      },
      salmo: {
        key: 'salmo',
        tabLabel: 'Salmo · Sl 66(67)',
        label: 'Salmo Responsorial · Sl 66(67)',
        title: 'Que Deus nos dê a sua graça e sua bênção!',
        refrain: 'R. Que Deus nos dê a sua graça e sua bênção!',
        blocks: [
          '1. Que Deus nos dê a sua graça e sua bênção, e sua face resplandeça sobre nós!',
          '2. Que na terra se conheça o seu caminho e a sua salvação por entre os povos.',
          '3. Exulte de alegria a terra inteira, pois julgais o universo com justiça.',
        ],
      },
      evangelho: {
        key: 'evangelho',
        tabLabel: 'Evangelho · Lc 2,16-21',
        label: 'Evangelho · Lc 2,16-21',
        title: 'Proclamação do Evangelho de Jesus Cristo segundo Lucas',
        blocks: [
          'Naquele tempo, os pastores foram às pressas a Belém e encontraram Maria e José, e o recém-nascido deitado na manjedoura.',
          'Quanto a Maria, guardava todos esses fatos e meditava sobre eles em seu coração. Quando se completaram os oito dias para a circuncisão do menino, deram-lhe o nome de Jesus. — Palavra da Salvação.',
        ],
      },
    },
  },
};

export const INITIAL_PROJECTOR_STATE: ProjectorState = {
  category: 'Música · Entrada',
  title: 'Eis-me aqui, Senhor',
  content:
    'Eis-me aqui, Senhor, para fazer a Tua vontade, para viver no Teu amor e caminhar com o Teu povo em comunhão.',
  imageUrl: '',
  pinImage: true,
  fixedNotice: 'Paróquia Santo Antônio · Dízimo é partilha e gratidão',
  freeNotice:
    'Inscrições abertas para a catequese de adultos na secretaria paroquial após a missa.',
  updatedAt: 0,
};

export const INITIAL_PENDING_USERS: PendingUser[] = [
  {
    id: 'req-1',
    name: 'Lucas Ferreira Lima',
    birthDate: '14/05/1998',
    email: 'lucas.lima@paroquia.org.br',
    whatsapp: '(11) 99123-4455',
    requestedRole: 'Músico',
    assignedRole: 'Músico',
  },
  {
    id: 'req-2',
    name: 'Beatriz Costa',
    birthDate: '22/09/1995',
    email: 'beatriz.pascom@paroquia.org.br',
    whatsapp: '(11) 98444-1122',
    requestedRole: 'Pascom',
    assignedRole: 'Pascom',
  },
];

export const INITIAL_ACTIVE_USERS: ActiveUser[] = [
  {
    id: 'u-admin-cn',
    name: 'Instrumentistas Canção Nova',
    initials: 'CN',
    email: 'cantorescn@gmail.com',
    role: 'Admin',
    team: 'Coordenação Paroquial',
  },
  {
    id: 'u-1',
    name: 'Pe. Antônio Silva',
    initials: 'PA',
    email: 'pe.antonio@paroquia.org.br',
    role: 'Admin',
    team: 'Coordenação Paroquial',
  },
  {
    id: 'u-2',
    name: 'Mariana Oliveira',
    initials: 'MO',
    email: 'mariana@paroquia.org.br',
    role: 'Líder de Equipe',
    team: 'Equipe Santa Cecília',
  },
  {
    id: 'u-3',
    name: 'Rafael Mendes',
    initials: 'RM',
    email: 'rafael.pascom@paroquia.org.br',
    role: 'Pascom',
    team: 'Pascom Matriz',
  },
];

export const INITIAL_TEAMS: ParishTeam[] = [
  {
    id: 'team-1',
    name: 'Equipe Santa Cecília',
    leader: 'Mariana Oliveira',
    membersCount: 8,
    members: [
      'Mariana Oliveira (Voz)',
      'Lucas Ferreira (Violão)',
      'Beatriz Santos (Teclado)',
      'Ana Paula Costa (Salmista)',
      'Rafael Mendes (Pascom)',
      'João Pedro (Baixo)',
      'Clara Souza (Violino)',
      'Mateus Lima (Cajón)',
    ],
  },
  {
    id: 'team-2',
    name: 'Ministério Jovem',
    leader: 'Rafael Mendes',
    membersCount: 6,
    members: [
      'Rafael Mendes (Violão)',
      'Gabriel Rocha (Voz)',
      'Fernanda Alves (Voz)',
      'Juliana Prado (Salmista)',
      'Tiago Nunes (Projeção)',
      'Camila Duarte (Teclado)',
    ],
  },
  {
    id: 'team-3',
    name: 'Pascom Matriz',
    leader: 'Beatriz Costa',
    membersCount: 5,
    members: [
      'Beatriz Costa (Coordenação)',
      'Rafael Mendes (Projeção)',
      'Tiago Nunes (Transmissão)',
      'Letícia Martins (Artes)',
      'Pedro Henrique (Fotografia)',
    ],
  },
];

export const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-1',
    title: 'Ensaio Geral · Matriz',
    meta: 'Hoje, 20h00',
    body: 'Passagem de som com a equipe de projeção Pascom. Enviado via WhatsApp e E-mail.',
    tone: 'primary',
  },
  {
    id: 'ann-2',
    title: 'Aviso no Projetor',
    meta: 'Fixo',
    body: 'Inscrições abertas para a catequese de adultos na secretaria paroquial.',
    tone: 'secondary',
  },
];

export const INITIAL_BRANDING: SiteBranding = {
  parishName: 'Paróquia Santo Antônio',
  portalName: 'Cifra Católica - Canção Nova',
  logoUrl: '',
  primaryColor: '#5F030A',
  secondaryColor: '#006A61',
  cancaoNovaUrl: 'https://liturgia.cancaonova.com/pb/',
  youtubePsalmUrl: '',
};

export const EXTRA_ROSTER_CANDIDATES = [
  'João Pedro · Baixo',
  'Clara Souza · Violino',
  'Mateus Lima · Bateria/Cajón',
  'Gabriel Rocha · Voz e Violão',
  'Fernanda Alves · Voz',
];
