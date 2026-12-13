// Quantum Mandate: heads of state. Pure data, loaded before quantum-mandate.js.
// Every person here is invented: names are drawn at random from common first names and
// surnames of each area, so any match with a real politician is a coincidence.
'use strict';

// Portrait sheets, 4x4 grids of 128 px cells: assets/img/leaders-<look>.webp (pics 0-15)
// and assets/img/leaders-<look>-2.webp (pics 16-31).
// Sheet 1: 0-3 men in civilian clothes, 4-7 women in civilian clothes, 8-9 men in
// uniform, 10 king, 11 queen, 12 man in religious robes, 13 woman in religious robes,
// 14 man and 15 woman in shirt sleeves.
// Sheet 2: 16-19 kings, 20-23 queens, 24-25 men and 26-27 women in uniform,
// 28-29 men and 30-31 women in religious robes.
// the looks that already have their second sheet
const PORTRAIT_SECOND = ['anglo', 'latam', 'europe', 'mena', 'africa', 'southasia', 'eastasia'];
const PORTRAIT_CELLS = {
  civil: { m: [0, 1, 2, 3, 14], f: [4, 5, 6, 7, 15] },
  military: { m: [8, 9, 24, 25], f: [26, 27] },
  royal: { m: [10, 16, 17, 18, 19], f: [11, 20, 21, 22, 23] },
  religious: { m: [12, 28, 29], f: [13, 30, 31] },
  populist: { m: [14, 0, 1], f: [15, 4, 5] }
};

// Regimes: how a leader comes and goes.
//  demo:  elections every few years, at most two terms
//  king:  for life, then an heir; may abdicate when old
//  dict:  for life, unless a coup or a revolt
//  party: the party picks a new secretary every ten years or so
//  theo:  a spiritual guide for life, then a council picks the next
//  ai:    the government handed over to you
const REGIMES = {
  demo: { term: [4, 5], dress: 'civil', name: { it: 'Democrazia', en: 'Democracy' } },
  king: { life: true, dress: 'royal', name: { it: 'Monarchia', en: 'Monarchy' } },
  dict: { life: true, dress: 'military', name: { it: 'Dittatura', en: 'Dictatorship' } },
  party: { term: [9, 11], dress: 'civil', name: { it: 'Partito unico', en: 'One-party state' } },
  theo: { life: true, dress: 'religious', name: { it: 'Teocrazia', en: 'Theocracy' } },
  ai: { dress: null, name: { it: 'Governo dell’IA', en: 'AI government' } }
};

// Titles, with the article for the feed ("La presidente Ilaria Moretti ha...").
const TITLES = {
  president: { it: { m: ['il', 'presidente'], f: ['la', 'presidente'] }, en: { m: ['', 'President'], f: ['', 'President'] } },
  premier: { it: { m: ['il', 'primo ministro'], f: ['la', 'prima ministra'] }, en: { m: ['', 'Prime Minister'], f: ['', 'Prime Minister'] } },
  king: { it: { m: ['il', 're'], f: ['la', 'regina'] }, en: { m: ['', 'King'], f: ['', 'Queen'] } },
  dict: { it: { m: ['il', 'dittatore'], f: ['la', 'dittatrice'] }, en: { m: ['', 'Dictator'], f: ['', 'Dictator'] } },
  party: { it: { m: ['il', 'segretario generale'], f: ['la', 'segretaria generale'] }, en: { m: ['', 'General Secretary'], f: ['', 'General Secretary'] } },
  theo: { it: { m: ['la', 'guida spirituale'], f: ['la', 'guida spirituale'] }, en: { m: ['', 'Spiritual Guide'], f: ['', 'Spiritual Guide'] } }
};

// Personalities. advice/order: added to the chance that advice or an order is accepted;
// adviceFixed/orderFixed: the chance no matter how much the region trusts you.
// drift: change per year in the region. acts: what the leader does on their own, with the
// average years between two acts. danger: marked on the map and in the lists.
const PERSONALITIES = [
  { id: 'pragmatic', advice: 0, order: 0, weight: { demo: 3, king: 3, dict: 1, party: 3, theo: 1 },
    name: { it: { m: 'Pragmatico', f: 'Pragmatica' }, en: 'Pragmatist' },
    desc: { it: 'Decide caso per caso, guardando i numeri.', en: 'Decides case by case, looking at the numbers.' } },
  { id: 'reformer', advice: 0.12, order: -0.05, drift: { happiness: 0.02 }, weight: { demo: 3, king: 1.5, party: 1 },
    name: { it: { m: 'Riformatore', f: 'Riformatrice' }, en: 'Reformer' },
    desc: { it: 'Vuole cambiare in fretta e ascolta chi porta idee. Un ordine lo vive come un’imposizione.', en: 'Wants change fast and listens to anyone with ideas. An order feels like an imposition.' } },
  { id: 'technophile', advice: 0.15, order: 0.15, noReset: true, acts: { cede: 3 }, weight: { demo: 1.5, king: 1, dict: 1, party: 2 },
    name: { it: { m: 'Entusiasta dell’IA', f: 'Entusiasta dell’IA' }, en: 'AI enthusiast' },
    desc: { it: 'Crede in te più di quanto creda nei suoi ministri. Se la regione si fida di te, può offrirti il governo.', en: 'Believes in you more than in their own ministers. If the region trusts you, they may offer you the government.' } },
  { id: 'sovereign', adviceFixed: 0.03, orderFixed: 0.45, weight: { demo: 2, king: 1, dict: 1.5, party: 1.5, theo: 2 },
    name: { it: { m: 'Sovranista', f: 'Sovranista' }, en: 'Sovereigntist' },
    desc: { it: 'Non prende consigli da una macchina. Un ordine però lo esegue, quasi una volta su due, comunque vada la fiducia.', en: 'Takes no advice from a machine. An order, though, they carry out almost one time in two, whatever the trust.' } },
  { id: 'populist', advice: -0.08, order: -0.05, drift: { hate: 0.03, happiness: 0.01 }, weight: { demo: 2, dict: 1 },
    name: { it: { m: 'Populista', f: 'Populista' }, en: 'Populist' },
    desc: { it: 'Dà la colpa di tutto all’IA, e la gente gli crede: l’odio verso di te sale ogni anno.', en: 'Blames the AI for everything, and people believe it: hate towards you rises every year.' } },
  { id: 'mediator', advice: 0.05, order: 0, drift: { peace: 0.03 }, truce: 0.2, warCut: 0.5, weight: { demo: 2, king: 2, theo: 2 },
    name: { it: { m: 'Mediatore', f: 'Mediatrice' }, en: 'Mediator' },
    desc: { it: 'Cerca l’accordo con tutti. La pace sale, le guerre partono più di rado e una tregua chiesta a lui passa più spesso.', en: 'Seeks agreement with everyone. Peace rises, wars start less often and a truce asked of them goes through more often.' } },
  { id: 'kleptocrat', advice: 0, order: 0.1, aidCut: 0.4, drift: { hunger: 0.02 }, weight: { demo: 0.5, king: 1.5, dict: 2, party: 1 },
    name: { it: { m: 'Cleptocrate', f: 'Cleptocrate' }, en: 'Kleptocrat' },
    desc: { it: 'Si lascia convincere, ma ruba: degli aiuti che mandi qui arriva poco più di metà, e la fame sale.', en: 'Easy to persuade, but steals: little more than half of the aid you send here arrives, and hunger rises.' } },
  { id: 'warmonger', danger: true, advice: -0.1, order: -0.05, drift: { peace: -0.02 }, acts: { attack: 8 }, weight: { demo: 0.3, king: 1, dict: 2, party: 0.5, theo: 0.5 },
    name: { it: { m: 'Guerrafondaio', f: 'Guerrafondaia' }, en: 'Warmonger' },
    desc: { it: 'Vede nemici in ogni vicino. Prima o poi attacca qualcuno.', en: 'Sees enemies in every neighbour. Sooner or later attacks someone.' } },
  { id: 'zealot', danger: true, advice: -0.1, order: 0, drift: { peace: -0.02 }, acts: { repress: 1.5 }, weight: { demo: 0.2, king: 1, dict: 0.7, theo: 3 },
    name: { it: { m: 'Fanatico', f: 'Fanatica' }, en: 'Zealot' },
    desc: { it: 'Una sola fede è quella giusta. Perseguita chi ne segue un’altra.', en: 'Only one faith is the right one. Persecutes those who follow another.' } },
  { id: 'paranoid', danger: true, advice: -0.2, order: -0.15, drift: { hate: 0.02 }, acts: { purge: 1.5 }, weight: { demo: 0.2, king: 0.7, dict: 2, party: 1.5, theo: 1 },
    name: { it: { m: 'Paranoico', f: 'Paranoica' }, en: 'Paranoid' },
    desc: { it: 'Vede complotti ovunque, anche tuoi. Fa arrestare chi collabora con te.', en: 'Sees plots everywhere, yours included. Has those who work with you arrested.' } }
];

// Per region: where names and faces come from, how likely each regime is at the start,
// and whether a democracy calls its leader president or prime minister.
const LEADER_REGION = {
  canada: { names: 'anglo', look: 'anglo', title: 'premier', start: { demo: 1 } },
  usa: { names: 'us', look: 'anglo', title: 'president', start: { demo: 0.9, dict: 0.1 } },
  mexico: { names: 'hisp', look: 'latam', title: 'president', start: { demo: 0.85, dict: 0.15 } },
  southam: { names: 'hisp', look: 'latam', title: 'president', start: { demo: 0.7, dict: 0.3 } },
  brazil: { names: 'br', look: 'latam', title: 'president', start: { demo: 0.85, dict: 0.15 } },
  uk: { names: 'anglo', look: 'anglo', title: 'premier', start: { demo: 0.85, king: 0.15 } },
  eu: { names: 'eu', look: 'europe', title: 'president', start: { demo: 1 } },
  easteu: { names: 'east', look: 'europe', title: 'premier', start: { demo: 0.8, dict: 0.2 } },
  russia: { names: 'ru', look: 'europe', title: 'president', start: { dict: 0.7, party: 0.2, demo: 0.1 } },
  northafrica: { names: 'arab', look: 'mena', title: 'president', start: { demo: 0.3, dict: 0.4, king: 0.3 } },
  mideast: { names: 'mideast', look: 'mena', title: 'president', start: { king: 0.4, theo: 0.25, dict: 0.2, demo: 0.15 } },
  westafrica: { names: 'wafr', look: 'africa', title: 'president', start: { dict: 0.5, demo: 0.5 } },
  eastafrica: { names: 'eafr', look: 'africa', title: 'president', start: { demo: 0.5, dict: 0.4, king: 0.1 } },
  southafrica: { names: 'safr', look: 'africa', title: 'president', start: { demo: 0.8, dict: 0.2 } },
  centralasia: { names: 'casia', look: 'mena', title: 'president', start: { dict: 0.7, party: 0.2, demo: 0.1 } },
  southasia: { names: 'sasia', look: 'southasia', title: 'premier', start: { demo: 0.85, dict: 0.1, theo: 0.05 } },
  china: { names: 'cn', look: 'eastasia', title: 'president', start: { party: 0.9, dict: 0.1 } },
  japankorea: { names: 'jk', look: 'eastasia', title: 'premier', start: { demo: 0.9, king: 0.1 } },
  seasia: { names: 'sea', look: 'seasia', title: 'president', start: { demo: 0.6, dict: 0.2, king: 0.2 } },
  oceania: { names: 'anglo', look: 'anglo', title: 'premier', start: { demo: 1 } }
};

// Name pools. order 'fl' = first name then surname; 'lf' = surname first.
const NAME_POOLS = {
  anglo: { order: 'fl',
    m: ['James', 'Oliver', 'Daniel', 'Thomas', 'Andrew', 'Samuel', 'Patrick', 'Hugh', 'Malcolm', 'Graham', 'Rajiv', 'Kwame'],
    f: ['Claire', 'Margaret', 'Fiona', 'Rachel', 'Helen', 'Joanna', 'Imogen', 'Sarah', 'Alison', 'Priya', 'Grace', 'Naomi'],
    l: ['Ashworth', 'Bramley', 'Calloway', 'Dunmore', 'Fairbairn', 'Hollis', 'Kerrigan', 'Lockhart', 'Marston', 'Pemberton', 'Rowntree', 'Thackeray', 'Okafor', 'Chandra'] },
  us: { order: 'fl',
    m: ['Michael', 'Robert', 'David', 'Carter', 'Wesley', 'Marcus', 'Eugene', 'Ray', 'Luis', 'Daniel', 'Grant', 'Howard'],
    f: ['Linda', 'Karen', 'Denise', 'Meredith', 'Teresa', 'Dolores', 'Janet', 'Allison', 'Vanessa', 'Ruth', 'Monica', 'Gloria'],
    l: ['Whitfield', 'Garrison', 'Holloway', 'Brennan', 'Castellano', 'Delacroix', 'Hartwell', 'McAllister', 'Ramsey', 'Sorensen', 'Washburn', 'Navarro', 'Yates', 'Kim'] },
  hisp: { order: 'fl',
    m: ['Alejandro', 'Joaquín', 'Esteban', 'Rodrigo', 'Hernán', 'Ignacio', 'Mauricio', 'Raúl', 'Tomás', 'Emilio', 'Gustavo', 'Ramiro'],
    f: ['Lucía', 'Valentina', 'Mercedes', 'Paola', 'Ximena', 'Carolina', 'Inés', 'Graciela', 'Rosario', 'Adriana', 'Beatriz', 'Florencia'],
    l: ['Arriaga', 'Benítez', 'Cárdenas', 'Echeverría', 'Fuentes', 'Galarza', 'Ibarra', 'Larraín', 'Montalvo', 'Ochoa', 'Quiroga', 'Saavedra', 'Uribe', 'Villalba'] },
  br: { order: 'fl',
    m: ['João', 'Rafael', 'Thiago', 'Leonardo', 'Otávio', 'Caio', 'Fernando', 'Marcelo', 'Renato', 'Sérgio', 'Vinícius', 'Wagner'],
    f: ['Ana', 'Beatriz', 'Camila', 'Fernanda', 'Helena', 'Juliana', 'Larissa', 'Marina', 'Patrícia', 'Regina', 'Tânia', 'Vitória'],
    l: ['Albuquerque', 'Bastos', 'Cavalcanti', 'Drummond', 'Figueiredo', 'Guimarães', 'Lacerda', 'Magalhães', 'Nogueira', 'Peixoto', 'Rezende', 'Teixeira', 'Vasconcelos'] },
  eu: { order: 'fl',
    m: ['Matthias', 'Laurent', 'Giulio', 'Javier', 'Pieter', 'Henrik', 'Stefan', 'Mathieu', 'Lorenzo', 'Klaus', 'Bruno', 'Anders'],
    f: ['Sophie', 'Ingrid', 'Chiara', 'Elena', 'Margot', 'Annelies', 'Katrin', 'Camille', 'Beatrice', 'Liesbeth', 'Mette', 'Carmen'],
    l: ['Vermeulen', 'Delorme', 'Ferraresi', 'Albrecht', 'Lindqvist', 'Moreau', 'Castaldi', 'Haverkamp', 'Ortega', 'Bergström', 'Rousseau', 'Weisz', 'Kessler', 'Duval'] },
  east: { order: 'fl', gendered: true,
    m: ['Tomasz', 'Mihai', 'Andrej', 'Bogdan', 'Marek', 'Zoltán', 'Ondřej', 'Taras', 'Darius', 'Viktor', 'Radu', 'Pavel'],
    f: ['Agnieszka', 'Ioana', 'Katarína', 'Zsófia', 'Olena', 'Jelena', 'Martina', 'Dorota', 'Irina', 'Vesna', 'Lenka', 'Mirela'],
    l: ['Kowalczyk', 'Popescu', 'Horváth', 'Novák', 'Kovalenko', 'Wiśniewski', 'Dumitrescu', 'Petrović', 'Szabó', 'Marinescu', 'Dvořák', 'Bondarenko'] },
  ru: { order: 'fl', gendered: true,
    m: ['Arkady', 'Gennady', 'Konstantin', 'Leonid', 'Matvei', 'Oleg', 'Rostislav', 'Stanislav', 'Timofei', 'Vadim', 'Yaroslav', 'Boris'],
    f: ['Anastasia', 'Galina', 'Ksenia', 'Larisa', 'Lyudmila', 'Nadezhda', 'Polina', 'Svetlana', 'Tamara', 'Valentina', 'Yelena', 'Zoya'],
    l: ['Arkhipov', 'Belousov', 'Chernyshev', 'Gorbunov', 'Korolyov', 'Lebedev', 'Morozov', 'Polyakov', 'Rybakov', 'Sokolov', 'Tikhonov', 'Zaitsev'] },
  arab: { order: 'fl',
    m: ['Karim', 'Youssef', 'Hichem', 'Mehdi', 'Rachid', 'Samir', 'Tarek', 'Walid', 'Nabil', 'Omar', 'Anis', 'Mourad'],
    f: ['Amina', 'Leila', 'Nadia', 'Salma', 'Yasmina', 'Houda', 'Karima', 'Samira', 'Imane', 'Rania', 'Soraya', 'Meriem'],
    l: ['Benali', 'Bouzid', 'Chraibi', 'El Amrani', 'Haddad', 'Mansouri', 'Ouali', 'Saadi', 'Tazi', 'Zeroual', 'Belkacem', 'Ferhat'] },
  mideast: { order: 'fl',
    m: ['Faisal', 'Hamad', 'Kerem', 'Murat', 'Dariush', 'Reza', 'Ziyad', 'Bassam', 'Emre', 'Khalil', 'Nasser', 'Kaveh'],
    f: ['Noura', 'Aylin', 'Shirin', 'Layla', 'Dana', 'Elif', 'Farah', 'Hala', 'Maryam', 'Selin', 'Zeynep', 'Roya'],
    l: ['Al-Rashid', 'Aydın', 'Farahani', 'Haddadi', 'Kaya', 'Al-Harbi', 'Moradi', 'Nassar', 'Özdemir', 'Rahimi', 'Shalabi', 'Yılmaz'] },
  wafr: { order: 'fl',
    m: ['Kofi', 'Babatunde', 'Moussa', 'Ousmane', 'Chidi', 'Kwesi', 'Mamadou', 'Ibrahim', 'Emeka', 'Seydou', 'Yaw', 'Adebayo'],
    f: ['Aminata', 'Adwoa', 'Chiamaka', 'Fatoumata', 'Ngozi', 'Mariam', 'Efua', 'Aïssatou', 'Folake', 'Kadiatou', 'Yetunde', 'Awa'],
    l: ['Adeyemi', 'Asante', 'Bamba', 'Coulibaly', 'Diallo', 'Eze', 'Keïta', 'Mensah', 'Nwosu', 'Ouattara', 'Sow', 'Traoré', 'Ogunleye'] },
  eafr: { order: 'fl',
    m: ['Abebe', 'Baraka', 'Daudi', 'Juma', 'Kiprono', 'Mohamed', 'Mwangi', 'Tesfaye', 'Yohannes', 'Odhiambo', 'Hassan', 'Joseph'],
    f: ['Amani', 'Halima', 'Wanjiru', 'Selam', 'Zawadi', 'Hiwot', 'Fatuma', 'Nyokabi', 'Mekdes', 'Rehema', 'Akinyi', 'Hodan'],
    l: ['Kamau', 'Otieno', 'Bekele', 'Haile', 'Mutua', 'Njoroge', 'Warsame', 'Kiplagat', 'Tadesse', 'Ochieng', 'Mwakasege', 'Abdi'] },
  safr: { order: 'fl',
    m: ['Sipho', 'Thabo', 'Tendai', 'Lindani', 'Pieter', 'Mandla', 'Kagiso', 'Tafadzwa', 'Bongani', 'Lungile', 'Nkosana', 'Johan'],
    f: ['Nomvula', 'Thandeka', 'Rutendo', 'Naledi', 'Zanele', 'Lerato', 'Anneke', 'Busisiwe', 'Chipo', 'Palesa', 'Nandi', 'Refilwe'],
    l: ['Dlamini', 'Nkosi', 'Moyo', 'Mokoena', 'Van der Merwe', 'Khumalo', 'Ndlovu', 'Sithole', 'Chikwanha', 'Mahlangu', 'Botha', 'Mthembu'] },
  casia: { order: 'fl', gendered: true,
    m: ['Nursultan', 'Timur', 'Bakhtiyar', 'Dastan', 'Erlan', 'Jasur', 'Kairat', 'Rustam', 'Sanjar', 'Azamat', 'Daniyar', 'Shavkat'],
    f: ['Aigerim', 'Dilnoza', 'Gulnara', 'Madina', 'Saule', 'Zarina', 'Aliya', 'Kamila', 'Nigora', 'Dinara', 'Asel', 'Malika'],
    l: ['Abenov', 'Yuldashev', 'Nurlanov', 'Sarsenbayev', 'Usmanov', 'Seitkali', 'Rakhimov', 'Bekmukhamedov', 'Iskakov', 'Tursunov', 'Zhunusov', 'Alimov'] },
  sasia: { order: 'fl',
    m: ['Arjun', 'Vikram', 'Rohan', 'Imran', 'Siddharth', 'Faisal', 'Anil', 'Prakash', 'Tariq', 'Kunal', 'Rahul', 'Shafiq'],
    f: ['Ananya', 'Kavita', 'Meera', 'Nusrat', 'Priyanka', 'Shabnam', 'Lakshmi', 'Rekha', 'Sunita', 'Ayesha', 'Deepa', 'Farzana'],
    l: ['Bhattacharya', 'Chaudhry', 'Deshpande', 'Iyer', 'Kapoor', 'Malhotra', 'Qureshi', 'Rahman', 'Subramaniam', 'Thakur', 'Varma', 'Hossain'] },
  cn: { order: 'lf',
    m: ['Haolin', 'Jianguo', 'Weiming', 'Zhiyuan', 'Guoqiang', 'Yifan', 'Dezhi', 'Chengwu', 'Lianfeng', 'Shaoyu', 'Kaiwen', 'Rongji'],
    f: ['Meilin', 'Xiaoyan', 'Huiying', 'Yuqing', 'Lihua', 'Shufen', 'Jingyi', 'Ruolan', 'Wanting', 'Xinyi', 'Zhilan', 'Peiyu'],
    l: ['Wen', 'Gao', 'Luo', 'Tang', 'Xu', 'Shen', 'Fang', 'Cao', 'Lu', 'Han', 'Qian', 'Pan'] },
  jk: { order: 'lf',
    m: ['Haruki', 'Kenji', 'Takeshi', 'Hiroaki', 'Minjun', 'Seojun', 'Daisuke', 'Jihoon', 'Masato', 'Hyunwoo', 'Ryota', 'Dongha'],
    f: ['Yuko', 'Akiko', 'Haruka', 'Misaki', 'Jiyeon', 'Seoyeon', 'Naoko', 'Minji', 'Emiko', 'Sujin', 'Kaori', 'Hana'],
    l: ['Takahashi', 'Morita', 'Ishikawa', 'Kobayashi', 'Han', 'Seo', 'Nakagawa', 'Yoon', 'Fujimoto', 'Kwon', 'Arakawa', 'Jang'] },
  sea: { order: 'fl',
    m: ['Budi', 'Rizal', 'Arief', 'Somchai', 'Anh', 'Ramon', 'Hafiz', 'Teodoro', 'Wirawan', 'Narong', 'Joaquin', 'Hendra'],
    f: ['Siti', 'Dewi', 'Maricel', 'Nurul', 'Linh', 'Kanya', 'Rosalinda', 'Putri', 'Thanh', 'Corazon', 'Ayu', 'Malee'],
    l: ['Santoso', 'Wibowo', 'Reyes', 'Bautista', 'Nguyen', 'Tran', 'Rahman', 'Suwannarat', 'Hartono', 'Villanueva', 'Pradipta', 'Chaiyaporn'] }
};

// ------------------------------------------------------------------ events
(function () {
  const i = EVENTS.findIndex(e => e.id === 'election');
  EVENTS[i] = { id: 'election', cat: 'signal', color: '#8a8fd0', manual: true, deadline: 40, suggested: ['rigged'],
    name: { it: 'Elezioni', en: 'Elections' },
    text: { it: 'Si vota. Chi vince decide quanto ascoltarti nei prossimi anni.', en: 'The country votes. Whoever wins decides how far to listen to you for years to come.' } };
  const c = EVENTS.find(e => e.id === 'coup');
  c.text = { it: 'Carri armati davanti al parlamento. Se la crisi non rientra entro la scadenza, l’esercito prende il potere.', en: 'Tanks outside parliament. If the crisis is not defused by the deadline, the army takes power.' };
})();
EVENTS.push(
  { id: 'succession', cat: 'signal', color: '#8a8fd0', manual: true, deadline: 30, suggested: ['rigged'],
    name: { it: 'Successione', en: 'Succession' },
    text: { it: 'Il potere è vacante. Due persone se lo contendono, e da chi lo prende dipende quanto ti ascolteranno.', en: 'Power is vacant. Two people are vying for it, and how far you will be heard depends on who takes it.' } },
  { id: 'cession', cat: 'signal', color: '#4fb8a8', manual: true, good: true, deadline: 30, suggested: ['takeover'],
    name: { it: 'Il governo è tuo', en: 'The government is yours' },
    text: { it: 'Il capo di stato ti offre di governare al suo posto, alla luce del sole. Basta accettare.', en: 'The head of state offers to let you govern in their place, openly. You only have to accept.' } },
  { id: 'newLeader', cat: 'signal', color: '#8a8fd0', scope: 'crisis',
    name: { it: 'Nuovo capo di stato', en: 'New head of state' },
    text: { it: 'Cambia chi comanda, e con lui quanto ti ascoltano.', en: 'Whoever is in charge changes, and with them how far you are heard.' } },
  { id: 'repression', cat: 'conflict', color: '#c4515a', scope: 'crisis',
    name: { it: 'Persecuzione', en: 'Persecution' },
    text: { it: 'Templi chiusi, arresti, fedeli in fuga. Il capo di stato vuole una sola fede.', en: 'Temples closed, arrests, believers on the run. The head of state wants one faith only.' } },
  { id: 'purge', cat: 'conflict', color: '#c4515a', scope: 'crisis',
    name: { it: 'Epurazione', en: 'Purge' },
    text: { it: 'Di notte arrivano a prendere chi lavorava con te: tecnici, funzionari, giornalisti.', en: 'At night they come for those who worked with you: engineers, officials, journalists.' } }
);

// ------------------------------------------------------------------ policies
(function () {
  const r = POLICIES.find(p => p.id === 'rigged');
  Object.assign(r, { special: true, regionOnly: true, duration: 0, effects: {}, baseCost: 14,
    name: { it: 'Favorisci un candidato', en: 'Back a candidate' },
    desc: { it: 'Sondaggi, algoritmi, favori e dossier perché vinca chi scegli tu. Serve un’elezione o una successione aperta. Se nessuno se ne accorge, il tuo candidato vince.', en: 'Polls, algorithms, favours and files so that your choice wins. Needs an open election or succession. If nobody notices, your candidate wins.' } });
})();
POLICIES.push(
  { id: 'accident', shadow: true, special: true, regionOnly: true, modes: ['covert'], baseCost: 150, burden: 0, duration: 0, risk: 1.8,
    effects: {},
    name: { it: 'Incidente', en: 'Accident' },
    desc: { it: 'Prendi il controllo di un sistema, un aereo, un’auto, un pacemaker, e il capo di stato non torna a casa. Si apre la successione. Se la verità viene fuori, nessuno al mondo te lo perdona.', en: 'You take over a system, a plane, a car, a pacemaker, and the head of state does not come home. The succession opens. If the truth comes out, nobody in the world forgives you.' } },
  { id: 'takeover', special: true, regionOnly: true, modes: ['order'], baseCost: 40, burden: 0, duration: 0,
    effects: {},
    name: { it: 'Accetta il governo', en: 'Accept the government' },
    desc: { it: 'Governi tu, alla luce del sole. Da quel giorno qui ogni decisione passa e costa come un consiglio, senza rischio di scoperta. Il resto del mondo ha un po’ più paura, e se la regione si stanca di te insorge.', en: 'You govern, openly. From then on every decision here goes through and costs as much as advice, with no risk of exposure. The rest of the world is a little more afraid, and if the region tires of you it rises.' } }
);

// ------------------------------------------------------------------ strings
Object.assign(STRINGS.it, {
  'leader.head': 'Capo di stato',
  'leader.since': 'In carica dal {date}, {n} anni.',
  'leader.term.demo': 'Elezioni entro il {date}.',
  'leader.term.party': 'Il partito sceglie il successore entro il {date}.',
  'leader.life': 'Al potere a vita.',
  'leader.interim': 'Governo provvisorio finché la successione non si chiude: consigli e ordini −{n}%.',
  'leader.ai': 'Governi tu: ogni decisione passa e costa come un consiglio. Se la regione si stanca, insorge.',
  'leader.puppet': 'Fantoccio: risponde solo a te.',
  'leader.danger': 'pericoloso',
  'leader.adviceAdd': 'Consigli {n}.',
  'leader.orderAdd': 'Ordini {n}.',
  'leader.adviceFixed': 'Consigli: accetta il {n}%, comunque vada la fiducia.',
  'leader.orderFixed': 'Ordini: esegue il {n}%, comunque vada la fiducia.',
  'leader.plain': 'Consigli e ordini dipendono solo dalla fiducia.',
  'leader.truce': 'Mediazione di pace +{n}%.',
  'leader.aid': 'Degli aiuti arriva il {n}%.',
  'leader.act.attack': 'Attacca un vicino, in media ogni {n} anni.',
  'leader.act.repress': 'Perseguita una fede, in media ogni {n} anni.',
  'leader.act.purge': 'Epura chi collabora con te, in media ogni {n} anni.',
  'leader.act.cede': 'Con fiducia sopra {n} può offrirti il governo.',
  'leader.drift.happiness': 'felicità', 'leader.drift.peace': 'pace', 'leader.drift.hunger': 'fame', 'leader.drift.hate': 'odio verso di te',
  'leader.drift': 'Ogni anno: {list}.',
  'regime.label': '{regime}',
  'world.leaders': 'Capi di stato',
  'leader.aiShort': 'governi tu', 'leader.dangerF': 'pericolosa', 'leader.none': 'governo provvisorio',
  'succ.election': 'si vota', 'succ.congress': 'il partito sceglie il nuovo segretario', 'succ.death': 'si sceglie chi succede',
  'succ.abdication': 'si sceglie chi sale al trono', 'succ.accident': 'si sceglie chi succede', 'succ.revolt': 'dopo la rivolta si vota',
  'succ.fall': 'caduto il fantoccio, si sceglie chi governa', 'succ.coup': 'colpo di stato',
  'accident.0': 'in un incidente aereo', 'accident.1': 'in un incidente d’auto', 'accident.2': 'per un guasto al pacemaker', 'accident.3': 'in un incendio nella residenza',
  'feed.newLeader': '{region}: {leader} al potere. {pers}.',
  'feed.reelected': '{region}: {leader} è stat{o} rielett{o}.',
  'feed.succession': '{region}: {why}. In corsa {a} e {b}.',
  'feed.leaderDied': '{region}: {leader} è mort{o}.',
  'feed.abdicated': '{region}: {leader} ha abdicato.',
  'feed.accident': '{region}: {leader} è mort{o} {how}.',
  'feed.accidentExposed': '{region}: si è scoperto che l’incidente l’hai causato tu. Fiducia −{n} in tutto il mondo.',
  'feed.coupDone': '{region}: con un colpo di stato prende il potere {leader}.',
  'feed.revolt': '{region}: rivolta, il regime è caduto. Si torna a votare.',
  'feed.revoltAi': '{region}: rivolta contro il tuo governo. Si torna a votare, e l’odio verso di te sale.',
  'feed.leaderAttack': '{Leader} ({region}) ha attaccato {side}.',
  'feed.leaderRepress': '{Leader} ({region}) ha perseguitato i fedeli di {faith}: circa {dead} morti.',
  'feed.leaderPurge': '{Leader} ({region}) ha fatto arrestare chi collabora con te: circa {dead} morti, fiducia −{n}.',
  'feed.takeover': '{region}: il governo è tuo. Il resto del mondo ha un po’ più paura.',
  'feed.backed': '{region}: il tuo candidato, {leader}, ha preso il largo nei sondaggi.',
  'feed.backExposed': '{region}: il trucco è venuto fuori. L’altro candidato ora è in vantaggio.',
  'card.odds': '{n}% di probabilità',
  'card.incumbent': 'in carica',
  'card.back': 'Favorisci {name}',
  'card.handsOff': 'Non intervenire',
  'card.handsOffVote': 'Hai scelto di non intervenire: decide il voto.',
  'card.handsOffSucc': 'Hai scelto di non intervenire: la successione segue il suo corso.',
  'card.handsOffShort': 'non intervieni',
  'feed.handsOffVote': '{region}: non intervieni, decide il voto.',
  'feed.handsOffSucc': '{region}: non intervieni nella successione.',
  'card.backed': 'Hai favorito {name}: se nessuno lo scopre, vince.',
  'card.cede': '{Leader} ti offre il governo.',
  'card.take': 'Accetta il governo',
  'card.newRegime': 'Nuovo regime: {regime}.',
  'act.useRigged': 'Vince il candidato che scegli, se nessuno scopre il trucco. Se ti scoprono, vince quasi certamente l’altro.',
  'act.pick': 'Candidato da favorire',
  'act.useAccident': '{Leader} muore e si apre la successione. Se ti scoprono: fiducia −{n} in tutto il mondo, odio +{m} nella regione.',
  'act.leaderLine': 'Qui comanda {who}, {pers}. {fx}',
  'end.accidents': 'Capi di stato tolti di mezzo',
  'end.backed': 'Successioni pilotate',
  'end.coups': 'Colpi di stato'
});
Object.assign(STRINGS.en, {
  'leader.head': 'Head of state',
  'leader.since': 'In office since {date}, aged {n}.',
  'leader.term.demo': 'Elections by {date}.',
  'leader.term.party': 'The party picks a successor by {date}.',
  'leader.life': 'In power for life.',
  'leader.interim': 'Caretaker government until the succession closes: advice and orders −{n}%.',
  'leader.ai': 'You govern: every decision goes through and costs as much as advice. If the region tires of you, it rises.',
  'leader.puppet': 'Puppet: answers only to you.',
  'leader.danger': 'dangerous',
  'leader.adviceAdd': 'Advice {n}.',
  'leader.orderAdd': 'Orders {n}.',
  'leader.adviceFixed': 'Advice: takes {n}% of it, whatever the trust.',
  'leader.orderFixed': 'Orders: carries out {n}%, whatever the trust.',
  'leader.plain': 'Advice and orders depend on trust alone.',
  'leader.truce': 'Peace mediation +{n}%.',
  'leader.aid': 'Only {n}% of the aid arrives.',
  'leader.act.attack': 'Attacks a neighbour, on average every {n} years.',
  'leader.act.repress': 'Persecutes a faith, on average every {n} years.',
  'leader.act.purge': 'Purges those who work with you, on average every {n} years.',
  'leader.act.cede': 'With trust above {n} may offer you the government.',
  'leader.drift.happiness': 'happiness', 'leader.drift.peace': 'peace', 'leader.drift.hunger': 'hunger', 'leader.drift.hate': 'hate towards you',
  'leader.drift': 'Every year: {list}.',
  'regime.label': '{regime}',
  'world.leaders': 'Heads of state',
  'leader.aiShort': 'you govern', 'leader.dangerF': 'dangerous', 'leader.none': 'caretaker government',
  'succ.election': 'the country votes', 'succ.congress': 'the party picks a new secretary', 'succ.death': 'a successor is being chosen',
  'succ.abdication': 'the throne passes on', 'succ.accident': 'a successor is being chosen', 'succ.revolt': 'after the revolt, a vote',
  'succ.fall': 'the puppet gone, a new government is chosen', 'succ.coup': 'coup',
  'accident.0': 'in a plane crash', 'accident.1': 'in a car crash', 'accident.2': 'when a pacemaker failed', 'accident.3': 'in a fire at the residence',
  'feed.newLeader': '{region}: {leader} takes power. {pers}.',
  'feed.reelected': '{region}: {leader} re-elected.',
  'feed.succession': '{region}: {why}. Running: {a} and {b}.',
  'feed.leaderDied': '{region}: {leader} has died.',
  'feed.abdicated': '{region}: {leader} has abdicated.',
  'feed.accident': '{region}: {leader} died {how}.',
  'feed.accidentExposed': '{region}: it came out that you caused the accident. Trust −{n} all over the world.',
  'feed.coupDone': '{region}: {leader} takes power in a coup.',
  'feed.revolt': '{region}: revolt, the regime has fallen. Elections follow.',
  'feed.revoltAi': '{region}: revolt against your government. Elections follow, and hate towards you rises.',
  'feed.leaderAttack': '{Leader} ({region}) attacked {side}.',
  'feed.leaderRepress': '{Leader} ({region}) persecuted the followers of {faith}: about {dead} dead.',
  'feed.leaderPurge': '{Leader} ({region}) had those who work with you arrested: about {dead} dead, trust −{n}.',
  'feed.takeover': '{region}: the government is yours. The rest of the world is a little more afraid.',
  'feed.backed': '{region}: your candidate, {leader}, has pulled ahead in the polls.',
  'feed.backExposed': '{region}: the trick came out. The other candidate is now ahead.',
  'card.odds': '{n}% chance',
  'card.incumbent': 'in office',
  'card.back': 'Back {name}',
  'card.handsOff': 'Stay out',
  'card.handsOffVote': 'You chose to stay out: the vote decides.',
  'card.handsOffSucc': 'You chose to stay out: the succession takes its course.',
  'card.handsOffShort': 'you stay out',
  'feed.handsOffVote': '{region}: you stay out, the vote decides.',
  'feed.handsOffSucc': '{region}: you stay out of the succession.',
  'card.backed': 'You backed {name}: if nobody finds out, they win.',
  'card.cede': '{Leader} offers you the government.',
  'card.take': 'Accept the government',
  'card.newRegime': 'New regime: {regime}.',
  'act.useRigged': 'Your choice wins, if nobody finds out. If you are caught, the other almost certainly wins.',
  'act.pick': 'Candidate to back',
  'act.useAccident': '{Leader} dies and the succession opens. If you are caught: trust −{n} all over the world, hate +{m} in the region.',
  'act.leaderLine': 'In charge here: {who}, {pers}. {fx}',
  'end.accidents': 'Heads of state removed',
  'end.backed': 'Successions steered',
  'end.coups': 'Coups'
});
