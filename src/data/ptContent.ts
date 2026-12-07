import { BiblePlanId } from '../types/app';

export interface DailyInspiration {
  verse: string;
  reference: string;
  message: string;
}

export const DAILY_INSPIRATIONS: DailyInspiration[] = [
  {
    verse: 'Tudo posso naquele que me fortalece.',
    reference: 'Filipenses 4:13',
    message: 'Um dia de cada vez. A força de hoje é suficiente para o passo de hoje.',
  },
  {
    verse: 'As misericórdias do Senhor são a causa de não sermos consumidos; renovam-se cada manhã.',
    reference: 'Lamentações 3:22-23',
    message: 'Cada amanhecer é uma página limpa. Recomeçar faz parte da caminhada.',
  },
  {
    verse: 'Não temas, porque eu sou contigo; não te assombres, porque eu sou teu Deus.',
    reference: 'Isaías 41:10',
    message: 'Nos momentos de tentação ou cansaço, você não está a lutar sozinho.',
  },
  {
    verse: 'Guarda com toda a diligência o teu coração, porque dele procedem as fontes da vida.',
    reference: 'Provérbios 4:23',
    message: 'Pequenas escolhas diárias protegem a paz da sua mente e do seu espírito.',
  },
  {
    verse: 'Lâmpada para os meus pés é a tua palavra e luz para o meu caminho.',
    reference: 'Salmos 119:105',
    message: 'Mesmo quando não vê o caminho todo, a Palavra ilumina o próximo passo.',
  },
  {
    verse: 'Portanto, se alguém está em Cristo, nova criatura é; as coisas antigas já passaram.',
    reference: '2 Coríntios 5:17',
    message: 'O seu passado não define o seu futuro. Você está a ser renovado todos os dias.',
  },
  {
    verse: 'Sede fortes e corajosos; não temais, porque o Senhor vosso Deus vai convosco.',
    reference: 'Deuteronômio 31:6',
    message: 'A constância silenciosa vence batalhas que a pressa nunca venceria.',
  },
  {
    verse: 'Deixo-vos a paz, a minha paz vos dou; não se turbe o vosso coração.',
    reference: 'João 14:27',
    message: 'Respire fundo. A paz verdadeira nasce quando entrega as suas preocupações a Deus.',
  },
];

export const SOS_VERSES = [
  {
    verse: 'Não veio sobre vós tentação, senão humana; mas fiel é Deus, que não vos deixará tentar acima do que podeis, antes com a tentação dará também o escape.',
    reference: '1 Coríntios 10:13',
  },
  {
    verse: 'Sujeitai-vos, pois, a Deus, resisti ao diabo, e ele fugirá de vós.',
    reference: 'Tiago 4:7',
  },
  {
    verse: 'O Senhor é o meu refúgio e a minha fortaleza, o meu Deus, em quem confio.',
    reference: 'Salmos 91:2',
  },
  {
    verse: 'Vinde a mim, todos os que estais cansados e oprimidos, e eu vos aliviarei.',
    reference: 'Mateus 11:28',
  },
];

export const SOS_STRENGTH_QUOTES = [
  'Esta vontade é uma onda: ela sobe, atinge o pico em poucos minutos e depois passa. Respire e aguarde a onda baixar.',
  'Você não precisa vencer o mês inteiro agora. Só precisa vencer os próximos 15 minutos.',
  'O desconforto passageiro de dizer não é muito menor que o peso de desistir de si mesmo.',
  'Mude de ambiente agora: levante-se, beba água e procure luz natural.',
];

export const SOS_ACTIVITIES = [
  {
    id: 'walk',
    title: 'Caminhar 10 minutos',
    description: 'Saia da divisão onde está e caminhe em ritmo firme.',
    icon: 'Footprints',
  },
  {
    id: 'pray',
    title: 'Orar em voz alta',
    description: 'Fale com Deus com sinceridade sobre o que está a sentir agora.',
    icon: 'HeartHandshake',
  },
  {
    id: 'call',
    title: 'Ligar a alguém de confiança',
    description: 'Conversar 5 minutos com um amigo quebra o isolamento.',
    icon: 'PhoneCall',
  },
  {
    id: 'water',
    title: 'Beber água fria e lavar o rosto',
    description: 'Ajuda o sistema nervoso a desacelerar rapidamente.',
    icon: 'Droplets',
  },
  {
    id: 'journal',
    title: 'Escrever o que está a sentir',
    description: 'Dar nome à emoção reduz a intensidade do impulso.',
    icon: 'PenLine',
  },
];

export interface AddictionPreset {
  id: string;
  name: string;
  category: string;
  icon: string;
  color: string;
  defaultReasons: string[];
}

export const ADDICTION_PRESETS: AddictionPreset[] = [
  {
    id: 'pornografia',
    name: 'Pornografia',
    category: 'Pureza e Mente',
    icon: 'ShieldCheck',
    color: '#1E3A5F',
    defaultReasons: [
      'Ter a mente limpa e em paz diante de Deus',
      'Construir relacionamentos saudáveis e verdadeiros',
      'Recuperar energia, foco e respeito próprio',
    ],
  },
  {
    id: 'alcool',
    name: 'Álcool',
    category: 'Saúde e Sobriedade',
    icon: 'WineOff',
    color: '#0D9488',
    defaultReasons: [
      'Acordar com clareza e disposição física',
      'Estar presente de verdade para a minha família',
      'Cuidar do meu corpo como templo de Deus',
    ],
  },
  {
    id: 'cigarro',
    name: 'Cigarro / Vape',
    category: 'Saúde Respiratória',
    icon: 'Wind',
    color: '#0284C7',
    defaultReasons: [
      'Respirar livremente e ter mais fôlego',
      'Poupar dinheiro para os meus objetivos',
      'Viver com mais saúde e longevidade',
    ],
  },
  {
    id: 'redes_sociais',
    name: 'Redes Sociais em Excesso',
    category: 'Atenção e Tempo',
    icon: 'Smartphone',
    color: '#4F46E5',
    defaultReasons: [
      'Recuperar horas preciosas do meu dia',
      'Reduzir ansiedade e comparações',
      'Estar mais presente na vida real e na oração',
    ],
  },
  {
    id: 'jogos',
    name: 'Jogos em Excesso',
    category: 'Equilíbrio',
    icon: 'Gamepad2',
    color: '#7C3AED',
    defaultReasons: [
      'Investir tempo nos meus estudos, trabalho e família',
      'Dormir melhor e descansar de verdade',
    ],
  },
  {
    id: 'acucar',
    name: 'Açúcar / Compulsão',
    category: 'Alimentação',
    icon: 'Apple',
    color: '#16A34A',
    defaultReasons: [
      'Ter energia estável durante todo o dia',
      'Cuidar da minha saúde física com equilíbrio',
    ],
  },
  {
    id: 'apostas',
    name: 'Apostas',
    category: 'Paz Financeira',
    icon: 'Coins',
    color: '#C9963B',
    defaultReasons: [
      'Proteger as minhas finanças e a paz da minha casa',
      'Confiar na provisão de Deus e no trabalho honesto',
    ],
  },
];

export const RELAPSE_TRIGGERS = [
  'Stress',
  'Solidão',
  'Tédio',
  'Cansaço',
  'Ansiedade',
  'Tristeza',
  'Pressão social',
  'Insónia / Madrugada',
  'Outro',
];

export const TIME_OF_DAY_OPTIONS = [
  'Manhã (06h–12h)',
  'Tarde (12h–18h)',
  'Noite (18h–00h)',
  'Madrugada (00h–06h)',
];

export const ADDICTION_GOALS = [7, 30, 90, 180, 365];

export const ADDICTION_MILESTONES = [
  { days: 1, label: 'Primeiro Passo', description: '24 horas de coragem e decisão.' },
  { days: 3, label: 'Três Dias Firmes', description: 'Os primeiros impulsos estão a perder força.' },
  { days: 7, label: 'Uma Semana Limpa', description: '7 dias seguidos a escolher a liberdade.' },
  { days: 14, label: 'Duas Semanas', description: 'Novas rotas mentais a formar-se.' },
  { days: 30, label: 'Um Mês de Vitória', description: '30 dias de constância admirável.' },
  { days: 60, label: 'Sessenta Dias', description: 'Raízes profundas de autocontrolo.' },
  { days: 90, label: 'Noventa Dias', description: 'Marco transformador de renovação.' },
  { days: 180, label: 'Meio Ano Livre', description: '180 dias a honrar o seu propósito.' },
  { days: 365, label: 'Um Ano Inteiro', description: '365 dias de liberdade e testemunho.' },
];

export interface BiblePlanInfo {
  id: BiblePlanId;
  title: string;
  subtitle: string;
  durationLabel: string;
  dailyPace: string;
  targetDays: number;
}

export const BIBLE_PLANS: BiblePlanInfo[] = [
  {
    id: 'one_year',
    title: 'Bíblia em 1 Ano',
    subtitle: 'Percorra toda a Escritura com cerca de 3 a 4 capítulos por dia.',
    durationLabel: '365 dias',
    dailyPace: '3–4 capítulos/dia',
    targetDays: 365,
  },
  {
    id: 'nt_90',
    title: 'Novo Testamento em 90 Dias',
    subtitle: 'Foco na vida de Jesus, Atos e cartas apostólicas em 3 meses.',
    durationLabel: '90 dias',
    dailyPace: '3 capítulos/dia',
    targetDays: 90,
  },
  {
    id: 'psalms_proverbs',
    title: 'Salmos e Provérbios',
    subtitle: 'Sabedoria diária e orações para fortalecer o coração.',
    durationLabel: 'Contínuo',
    dailyPace: '1 Salmo + 1 Provérbio',
    targetDays: 60,
  },
  {
    id: 'free',
    title: 'Plano Livre',
    subtitle: 'Leia ao seu ritmo, escolhendo livremente o livro e capítulo do dia.',
    durationLabel: 'Flexível',
    dailyPace: 'Ao seu ritmo',
    targetDays: 30,
  },
];

export const BIBLE_MILESTONES = [
  { days: 7, label: '7 Dias na Palavra', description: 'Uma semana inteira a alimentar o espírito.' },
  { days: 30, label: '30 Dias Constantes', description: 'Um mês inteiro de comunhão diária.' },
  { days: 100, label: '100 Dias na Palavra', description: 'Cem dias firmes na leitura bíblica.' },
];

export const BIBLE_BOOKS = [
  'Génesis', 'Êxodo', 'Levítico', 'Números', 'Deuteronómio',
  'Josué', 'Juízes', 'Rute', '1 Samuel', '2 Samuel',
  '1 Reis', '2 Reis', '1 Crónicas', '2 Crónicas', 'Esdras',
  'Neemias', 'Ester', 'Jó', 'Salmos', 'Provérbios',
  'Eclesiastes', 'Cânticos', 'Isaías', 'Jeremias', 'Lamentações',
  'Ezequiel', 'Daniel', 'Oseias', 'Joel', 'Amós',
  'Obadias', 'Jonas', 'Miqueias', 'Naum', 'Habacuque',
  'Sofonias', 'Ageu', 'Zacarias', 'Malaquias',
  'Mateus', 'Marcos', 'Lucas', 'João', 'Atos',
  'Romanos', '1 Coríntios', '2 Coríntios', 'Gálatas', 'Efésios',
  'Filipenses', 'Colossenses', '1 Tessalonicenses', '2 Tessalonicenses',
  '1 Timóteo', '2 Timóteo', 'Tito', 'Filemom', 'Hebreus',
  'Tiago', '1 Pedro', '2 Pedro', '1 João', '2 João',
  '3 João', 'Judas', 'Apocalipse',
];

export interface HabitPreset {
  name: string;
  icon: string;
  color: string;
  scheduledTime: string;
  isFocusHabit?: boolean;
  focusMinutes?: number;
}

export const HABIT_PRESETS: HabitPreset[] = [
  { name: 'Acordar cedo', icon: 'Sunrise', color: '#C9963B', scheduledTime: '06:30' },
  { name: 'Beber 2L de água', icon: 'Droplets', color: '#0284C7', scheduledTime: '09:00' },
  { name: 'Fazer exercício físico', icon: 'Dumbbell', color: '#16A34A', scheduledTime: '07:30' },
  {
    name: 'Ficar longe do celular (1h)',
    icon: 'SmartphoneOff',
    color: '#1E3A5F',
    scheduledTime: '20:00',
    isFocusHabit: true,
    focusMinutes: 60,
  },
  { name: 'Dormir cedo', icon: 'Moon', color: '#4338CA', scheduledTime: '22:30' },
  { name: 'Ler um livro', icon: 'BookOpen', color: '#0D9488', scheduledTime: '21:00' },
  { name: 'Orar', icon: 'HeartHandshake', color: '#B45309', scheduledTime: '06:15' },
  { name: 'Meditar em silêncio', icon: 'Sparkles', color: '#059669', scheduledTime: '12:30' },
  { name: 'Estudar 30 minutos', icon: 'GraduationCap', color: '#2563EB', scheduledTime: '18:30' },
  { name: 'Arrumar o quarto', icon: 'Home', color: '#64748B', scheduledTime: '08:00' },
];

export const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export const LEVELS = [
  { name: 'Iniciante', minPoints: 0, description: 'O primeiro passo já transforma o caminho.' },
  { name: 'Persistente', minPoints: 150, description: 'A sua constância começa a criar raízes.' },
  { name: 'Firme', minPoints: 400, description: 'Mantém-se sólido mesmo nos dias difíceis.' },
  { name: 'Guerreiro', minPoints: 850, description: 'Disciplina, fé e coragem no dia a dia.' },
  { name: 'Mestre', minPoints: 1500, description: 'Exemplo vivo de renovação e domínio próprio.' },
];

export const COLOR_SWATCHES = [
  '#0F2544',
  '#1E3A5F',
  '#0D9488',
  '#16A34A',
  '#C9963B',
  '#0284C7',
  '#4F46E5',
  '#7C3AED',
  '#B45309',
];
