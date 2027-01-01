// Original bilingual teaching examples, generated from reviewed sentence patterns.
// Each topic is a noun phrase that follows "the lesson on" / "... का पाठ".
const topics: [string, string][] = [
  ['nouns','संज्ञाओं'], ['pronouns','सर्वनामों'], ['verbs','क्रियाओं'],
  ['adjectives','विशेषणों'], ['adverbs','क्रिया विशेषणों'], ['prepositions','संबंधबोधक शब्दों'],
  ['conjunctions','समुच्चयबोधक शब्दों'], ['articles','आर्टिकल'], ['plurals','बहुवचन'],
  ['capital letters','बड़े अक्षरों'], ['punctuation','विराम चिह्नों'], ['spelling','वर्तनी'],
  ['sentence types','वाक्यों के प्रकार'], ['questions','प्रश्नों'], ['negatives','नकारात्मक वाक्यों'],
  ['present tense','वर्तमान काल'], ['past tense','भूतकाल'], ['future tense','भविष्य काल'],
  ['passive voice','कर्मवाच्य'], ['direct speech','प्रत्यक्ष कथन'], ['reported speech','अप्रत्यक्ष कथन'],
  ['clauses','उपवाक्यों'], ['phrases','वाक्यांशों'], ['conditionals','शर्त वाले वाक्यों'],
  ['letter writing','पत्र लेखन'], ['essay writing','निबंध लेखन'], ['story writing','कहानी लेखन'],
  ['paragraphs','अनुच्छेदों'], ['formal emails','औपचारिक ईमेल'], ['notice writing','सूचना लेखन'],
  ['reading comprehension','पठन बोध'], ['synonyms','पर्यायवाची शब्दों'], ['antonyms','विलोम शब्दों'],
  ['idioms','मुहावरों'], ['word roots','शब्दमूलों'], ['prefixes','उपसर्गों'], ['suffixes','प्रत्ययों'],
  ['fractions','भिन्नों'], ['decimals','दशमलवों'], ['percentages','प्रतिशत'],
  ['addition','जोड़'], ['subtraction','घटाव'], ['multiplication','गुणा'], ['division','भाग'],
  ['geometry','ज्यामिति'], ['perimeter','परिमाप'], ['area','क्षेत्रफल'], ['volume','आयतन'],
  ['algebra','बीजगणित'], ['probability','प्रायिकता'], ['statistics','सांख्यिकी'],
  ['plants','पौधों'], ['animals','जानवरों'], ['food chains','खाद्य शृंखलाओं'],
  ['the water cycle','जल चक्र'], ['the solar system','सौरमंडल'], ['gravity','गुरुत्वाकर्षण'],
  ['light','प्रकाश'], ['sound','ध्वनि'], ['electricity','बिजली'], ['magnets','चुंबकों'],
  ['cells','कोशिकाओं'], ['the human heart','मानव हृदय'], ['the lungs','फेफड़ों'],
  ['weather','मौसम'], ['climate','जलवायु'], ['forests','वनों'], ['rivers','नदियों'],
  ['mountains','पहाड़ों'], ['oceans','महासागरों'], ['maps','मानचित्रों'], ['continents','महाद्वीपों'],
  ['ancient cities','प्राचीन नगरों'], ['democracy','लोकतंत्र'], ['local government','स्थानीय शासन'],
  ['public transport','सार्वजनिक परिवहन'], ['trade','व्यापार'], ['renewable energy','नवीकरणीय ऊर्जा'],
  ['recycling','पुनर्चक्रण'], ['digital literacy','डिजिटल साक्षरता'], ['art forms','कला रूपों'],
];
const people: [string, string, 'm' | 'f'][] = [
  ['Aarav','आरव','m'], ['Kabir','कबीर','m'], ['Rohan','रोहन','m'], ['Arjun','अर्जुन','m'],
  ['Dev','देव','m'], ['Ishaan','ईशान','m'], ['Neel','नील','m'], ['Veer','वीर','m'],
  ['Aditya','आदित्य','m'], ['Kunal','कुणाल','m'], ['Rahul','राहुल','m'], ['Vivek','विवेक','m'],
  ['Asha','आशा','f'], ['Riya','रिया','f'], ['Meera','मीरा','f'], ['Tara','तारा','f'],
  ['Anaya','अनाया','f'], ['Diya','दिया','f'], ['Ira','इरा','f'], ['Kavya','काव्या','f'],
  ['Nisha','निशा','f'], ['Pooja','पूजा','f'], ['Sana','सना','f'], ['Zoya','ज़ोया','f'],
];
const verbs = [
  ['read','reads','reading','पढ़'], ['learn','learns','learning','सीख'],
  ['explain','explains','explaining','समझा'], ['discuss','discusses','discussing','चर्चा कर'],
  ['understand','understands','understanding','समझ'], ['remember','remembers','remembering','याद कर'],
  ['teach','teaches','teaching','सिखा'], ['review','reviews','reviewing','दोहरा'],
] as const;
const forms = ['present','present-negative','present-question','continuous','continuous-negative',
  'continuous-question','past-continuous','past-negative','past-question'] as const;
const normalize = (s: string) => s.normalize('NFKC').toLowerCase().trim()
  .replace(/\s+/g, ' ').replace(/[.!?।]+$/u, '');

export const bankSize = topics.length * people.length * verbs.length * forms.length;
export function bankPair(index: number) {
  if (!Number.isInteger(index) || index < 0 || index >= bankSize) return undefined;
  const form = forms[index % forms.length];
  const verb = verbs[Math.floor(index / forms.length) % verbs.length];
  const person = people[Math.floor(index / (forms.length * verbs.length)) % people.length];
  const topic = topics[Math.floor(index / (forms.length * verbs.length * people.length))];
  const [name, hindiName, gender] = person;
  const [base, third, ing, root] = verb;
  const isF = gender === 'f';
  let en = '', hi = '';
  switch (form) {
    case 'present': en = name + ' ' + third + ' the lesson on ' + topic[0]; hi = hindiName + ' ' + topic[1] + ' का पाठ ' + root + (isF ? 'ती है' : 'ता है'); break;
    case 'present-negative': en = name + ' does not ' + base + ' the lesson on ' + topic[0]; hi = hindiName + ' ' + topic[1] + ' का पाठ नहीं ' + root + (isF ? 'ती है' : 'ता है'); break;
    case 'present-question': en = 'Does ' + name + ' ' + base + ' the lesson on ' + topic[0]; hi = 'क्या ' + hindiName + ' ' + topic[1] + ' का पाठ ' + root + (isF ? 'ती है' : 'ता है'); break;
    case 'continuous': en = name + ' is ' + ing + ' the lesson on ' + topic[0]; hi = hindiName + ' ' + topic[1] + ' का पाठ ' + root + (isF ? ' रही है' : ' रहा है'); break;
    case 'continuous-negative': en = name + ' is not ' + ing + ' the lesson on ' + topic[0]; hi = hindiName + ' ' + topic[1] + ' का पाठ नहीं ' + root + (isF ? ' रही है' : ' रहा है'); break;
    case 'continuous-question': en = 'Is ' + name + ' ' + ing + ' the lesson on ' + topic[0]; hi = 'क्या ' + hindiName + ' ' + topic[1] + ' का पाठ ' + root + (isF ? ' रही है' : ' रहा है'); break;
    case 'past-continuous': en = name + ' was ' + ing + ' the lesson on ' + topic[0]; hi = hindiName + ' ' + topic[1] + ' का पाठ ' + root + (isF ? ' रही थी' : ' रहा था'); break;
    case 'past-negative': en = name + ' was not ' + ing + ' the lesson on ' + topic[0]; hi = hindiName + ' ' + topic[1] + ' का पाठ नहीं ' + root + (isF ? ' रही थी' : ' रहा था'); break;
    case 'past-question': en = 'Was ' + name + ' ' + ing + ' the lesson on ' + topic[0]; hi = 'क्या ' + hindiName + ' ' + topic[1] + ' का पाठ ' + root + (isF ? ' रही थी' : ' रहा था'); break;
  }
  return { id: index, en: en + (form.includes('question') ? '?' : '.'), hi: hi + '।', topic: topic[0], form };
}

export function findBankPair(text: string, source: 'en' | 'hi') {
  const q = normalize(text);
  // Compare only topics present in the query, then generate their examples.
  for (let t = 0; t < topics.length; t++) {
    if (!q.includes(normalize(topics[t][source === 'en' ? 0 : 1]))) continue;
    const start = t * people.length * verbs.length * forms.length;
    const end = start + people.length * verbs.length * forms.length;
    for (let i = start; i < end; i++) {
      const pair = bankPair(i)!;
      if (normalize(pair[source]) === q) return pair;
    }
  }
  return undefined;
}

export function bankPage(page: number, query = '') {
  const size = 12;
  const q = normalize(query);
  const perTopic = people.length * verbs.length * forms.length;
  const topicIds = topics.map((_, i) => i).filter(i =>
    !q || normalize(topics[i].join(' ')).includes(q));
  const total = topicIds.length * perTopic;
  const safePage = Math.max(1, Math.min(Math.ceil(total / size) || 1, Math.floor(page) || 1));
  const pairs = Array.from({ length: Math.min(size, total - (safePage - 1) * size) }, (_, j) => {
    const index = (safePage - 1) * size + j;
    return bankPair(topicIds[Math.floor(index / perTopic)] * perTopic + index % perTopic)!;
  });
  return { pairs, total, page: safePage, pages: Math.ceil(total / size) };
}
