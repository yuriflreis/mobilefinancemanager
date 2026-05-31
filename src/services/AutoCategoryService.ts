import Category from '../database/models/Category';

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  'Alimentação': [
    'ifood', 'rappi', 'uber eats', 'mcdonalds', 'mc donalds', 'burguer', 'burger',
    'pizza', 'restaurante', 'lanchonete', 'mercado', 'supermercado', 'padaria',
    'acougue', 'feira', 'comida', 'lanche', 'almoco', 'jantar', 'refeicao',
    'sushi', 'churrasco', 'delivery', 'hortifruti', 'atacadao', 'assai',
  ],
  'Transporte': [
    'uber', '99app', '99 app', 'cabify', 'gasolina', 'combustivel', 'etanol',
    'passagem', 'onibus', 'metro', 'trem', 'estacionamento', 'pedagio', 'posto',
    'transporte', 'taxi', 'brt', 'metra',
  ],
  'Moradia': [
    'aluguel', 'condominio', 'energia eletrica', 'conta de luz', 'conta de agua',
    'internet', 'gas encanado', 'iptu', 'reforma', 'net', 'vivo', 'claro', 'tim', 'oi',
    'enel', 'sabesp', 'copel', 'cemig', 'luz', 'agua',
  ],
  'Saúde': [
    'farmacia', 'drogaria', 'remedio', 'medicamento', 'consulta medica',
    'medico', 'hospital', 'dentista', 'academia', 'plano de saude', 'exame',
    'clinica', 'laboratorio', 'ultrafarma', 'panvel', 'droga raia',
  ],
  'Lazer': [
    'cinema', 'teatro', 'show', 'viagem', 'hotel', 'netflix', 'spotify',
    'disney', 'amazon prime', 'hbo', 'jogo', 'bar', 'balada', 'clube',
    'parque', 'ingresso', 'steam', 'playstation', 'xbox',
  ],
  'Educação': [
    'faculdade', 'escola', 'curso', 'mensalidade escolar', 'udemy', 'alura',
    'livro', 'material escolar', 'universidade', 'colegio', 'apostila',
  ],
  'Vestuário': [
    'roupa', 'calcado', 'tenis', 'sapato', 'camisa', 'calca', 'vestido',
    'zara', 'renner', 'riachuelo', 'hering', 'nike', 'adidas', 'moda',
  ],
  'Serviços': [
    'manutencao', 'conserto', 'reparo', 'instalacao', 'faxina', 'limpeza',
    'eletricista', 'encanador', 'pintura', 'assistencia tecnica',
  ],
  'Salário': ['salario', 'holerite', 'folha de pagamento', 'pagamento mensal'],
  'Freelance': ['freelance', 'autonomo', 'freela', 'prestacao de servico'],
  'Investimentos': ['dividendo', 'rendimento', 'juros recebidos', 'resgate'],
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[áàãâä]/g, 'a')
    .replace(/[éèêë]/g, 'e')
    .replace(/[íìîï]/g, 'i')
    .replace(/[óòõôö]/g, 'o')
    .replace(/[úùûü]/g, 'u')
    .replace(/[ç]/g, 'c')
    .replace(/[ñ]/g, 'n');
}

export function suggestCategory(
  description: string,
  categories: Category[],
): Category | null {
  if (!description.trim()) return null;

  const normalized = normalize(description);

  for (const [categoryName, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const keyword of keywords) {
      if (normalized.includes(normalize(keyword))) {
        const match = categories.find(
          c => normalize(c.name) === normalize(categoryName),
        );
        if (match) return match;
      }
    }
  }

  return null;
}
