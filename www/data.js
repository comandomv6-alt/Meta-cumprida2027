const QUESTIONS = [
  {k:'goal', t:'Qual é a sua meta principal para 2027?', h:'Ex.: emagrecer 10 kg, juntar R$ 5.000, aprender inglês', type:'text'},
  {k:'why', t:'Por que essa meta é importante para você?', h:'Escreva o que você sente quando imagina conseguir.', type:'area'},
  {k:'missing', t:'O que ainda falta para concluir essa meta?', h:'Liste o que falta, mesmo que pareça muito.', type:'area'},
  {k:'done', t:'O que você já fez até agora?', h:'Qualquer passo conta, até o menor.', type:'area'},
  {k:'block', t:'O que costuma te atrapalhar?', h:'Cansaço, falta de tempo, procrastinação, dinheiro...', type:'area'},
  {k:'deadline', t:'Até quando você quer concluir?', h:'', type:'date'},
  {k:'time', t:'Quanto tempo por dia você consegue dedicar?', h:'', type:'select', opts:['5 minutos','15 minutos','30 minutos','1 hora ou mais']},
  {k:'hour', t:'Que horas você quer receber seu lembrete diário?', h:'', type:'time'}
];

const MESSAGES = [
  'Hoje é um bom dia para dar um passo, mesmo pequeno.',
  'Você não precisa estar motivado. Só precisa começar.',
  'Cada dia que você aparece te deixa mais perto da meta.',
  'Lembre por que você começou. Esse motivo continua valendo.',
  'Pequeno e todo dia vence grande e de vez em quando.',
  'Um dia ruim não apaga o seu progresso. Volte amanhã.',
  'Sua versão do fim do ano vai agradecer o que você fizer hoje.',
  'Disciplina é fazer mesmo sem vontade. Você consegue.',
  'Olhe para trás: você já avançou mais do que imagina.',
  'Cinco minutos já contam. Abra o app e faça sua missão.',
  'Quem desiste em fevereiro não é você. Siga em frente.',
  'Consistência vale mais que intensidade.',
  'Sua meta é grande, mas o próximo passo é pequeno.',
  'Orgulho de verdade vem de cumprir o que você prometeu a si mesmo.'
];

const MISSIONS = [
  'Escreva em uma frase o que você vai fazer hoje pela sua meta.',
  'Faça a menor ação possível da sua meta, por 5 minutos.',
  'Elimine uma distração que te atrapalha hoje.',
  'Conte para alguém qual é a sua meta.',
  'Releia o motivo pelo qual você começou.',
  'Separe hoje o que você vai precisar amanhã.',
  'Dê um passo que você vem adiando.'
];

const BADGES = [
  {id:'start', e:'🌱', n:'Primeiro passo', ok:s => s.total >= 1},
  {id:'s3', e:'🔥', n:'3 dias seguidos', ok:s => s.best >= 3},
  {id:'s7', e:'⚡', n:'7 dias seguidos', ok:s => s.best >= 7},
  {id:'s14', e:'💎', n:'14 dias seguidos', ok:s => s.best >= 14},
  {id:'s30', e:'👑', n:'30 dias seguidos', ok:s => s.best >= 30},
  {id:'t10', e:'🎯', n:'10 missões feitas', ok:s => s.total >= 10},
  {id:'t50', e:'🏆', n:'50 missões feitas', ok:s => s.total >= 50},
  {id:'win', e:'📖', n:'Primeira vitória no diário', ok:s => s.wins >= 1},
  {id:'goal', e:'🚀', n:'Meta concluída', ok:s => s.goalsDone >= 1}
];
