import { School, SchoolLevel, SenegalRegion } from '../types';

export const SENEGAL_REGIONS: SenegalRegion[] = [
  {
    id: 'dakar',
    name: 'Dakar',
    cities: ['Dakar', 'Pikine', 'Guédiawaye', 'Rufisque', 'Keur Massar'],
  },
  {
    id: 'thies',
    name: 'Thiès',
    cities: ['Thiès', 'Mbour', 'Tivaouane', 'Joal-Fadiouth'],
  },
  {
    id: 'diourbel',
    name: 'Diourbel',
    cities: ['Diourbel', 'Touba', 'Mbacké', 'Bambey'],
  },
  {
    id: 'saint-louis',
    name: 'Saint-Louis',
    cities: ['Saint-Louis', 'Richard-Toll', 'Dagana', 'Podor'],
  },
  {
    id: 'louga',
    name: 'Louga',
    cities: ['Louga', 'Kébémer', 'Linguère'],
  },
  {
    id: 'matam',
    name: 'Matam',
    cities: ['Matam', 'Ourossogui', 'Kanel', 'Ranérou'],
  },
  {
    id: 'tambacounda',
    name: 'Tambacounda',
    cities: ['Tambacounda', 'Bakel', 'Goudiry', 'Koumpentoum'],
  },
  {
    id: 'kedougou',
    name: 'Kédougou',
    cities: ['Kédougou', 'Salémata', 'Saraya'],
  },
  {
    id: 'kolda',
    name: 'Kolda',
    cities: ['Kolda', 'Vélingara', 'Médina Yoro Foulah'],
  },
  {
    id: 'sedhiou',
    name: 'Sédhiou',
    cities: ['Sédhiou', 'Bounkiling', 'Goudomp'],
  },
  {
    id: 'ziguinchor',
    name: 'Ziguinchor',
    cities: ['Ziguinchor', 'Bignona', 'Oussouye'],
  },
  {
    id: 'kaolack',
    name: 'Kaolack',
    cities: ['Kaolack', 'Nioro du Rip', 'Guinguinéo'],
  },
  {
    id: 'fatick',
    name: 'Fatick',
    cities: ['Fatick', 'Foundiougne', 'Gossas'],
  },
  {
    id: 'kaffrine',
    name: 'Kaffrine',
    cities: ['Kaffrine', 'Birkelane', 'Koungheul', 'Malem Hodar'],
  },
];

export const SENEGAL_SCHOOLS: School[] = [
  { id: 'sch-1', name: 'Lycée Lamine Guèye', type: 'Lycée', regionId: 'dakar', city: 'Dakar', isOfficialCatalog: true },
  { id: 'sch-2', name: 'Lycée Blaise Diagne', type: 'Lycée', regionId: 'dakar', city: 'Dakar', isOfficialCatalog: true },
  { id: 'sch-3', name: 'Lycée Seydina Limamou Laye', type: 'Lycée', regionId: 'dakar', city: 'Guédiawaye', isOfficialCatalog: true },
  { id: 'sch-4', name: 'Lycée John F. Kennedy', type: 'Lycée', regionId: 'dakar', city: 'Dakar', isOfficialCatalog: true },
  { id: 'sch-5', name: 'Collège Sacré-Cœur', type: 'Collège & Lycée', regionId: 'dakar', city: 'Dakar', isOfficialCatalog: true },
  { id: 'sch-6', name: 'Lycée Moderne de Rufisque', type: 'Lycée', regionId: 'dakar', city: 'Rufisque', isOfficialCatalog: true },
  { id: 'sch-7', name: 'Lycée Mariama Bâ', type: 'Lycée', regionId: 'dakar', city: 'Dakar', isOfficialCatalog: true },
  { id: 'sch-8', name: 'Lycée Malick Sy', type: 'Lycée', regionId: 'thies', city: 'Thiès', isOfficialCatalog: true },
  { id: 'sch-9', name: 'Lycée Demba Diop', type: 'Lycée', regionId: 'thies', city: 'Mbour', isOfficialCatalog: true },
  { id: 'sch-10', name: 'Lycée Cheikh Omar Foutiyou Tall', type: 'Lycée', regionId: 'saint-louis', city: 'Saint-Louis', isOfficialCatalog: true },
  { id: 'sch-11', name: 'Lycée Charles de Gaulle', type: 'Lycée', regionId: 'saint-louis', city: 'Saint-Louis', isOfficialCatalog: true },
  { id: 'sch-12', name: 'Lycée Valdiodio Ndiaye', type: 'Lycée', regionId: 'kaolack', city: 'Kaolack', isOfficialCatalog: true },
  { id: 'sch-13', name: 'Lycée Djignabo Bassène', type: 'Lycée', regionId: 'ziguinchor', city: 'Ziguinchor', isOfficialCatalog: true },
  { id: 'sch-14', name: 'Lycée Ahmadou Ndack Seck', type: 'Lycée', regionId: 'thies', city: 'Thiès', isOfficialCatalog: true },
  { id: 'sch-15', name: 'Lycée Mame Cheikh Mbaye', type: 'Lycée', regionId: 'tambacounda', city: 'Tambacounda', isOfficialCatalog: true },
  { id: 'sch-16', name: 'Lycée Alpha Molo Baldé', type: 'Lycée', regionId: 'kolda', city: 'Kolda', isOfficialCatalog: true },
  { id: 'sch-17', name: 'Lycée Cheikh Mouhamadou Moustapha Mbacké', type: 'Lycée', regionId: 'diourbel', city: 'Diourbel', isOfficialCatalog: true },
  { id: 'sch-18', name: 'Lycée Coumba Ndoffène Diouf', type: 'Lycée', regionId: 'fatick', city: 'Fatick', isOfficialCatalog: true },
  { id: 'sch-19', name: 'Lycée de Matam', type: 'Lycée', regionId: 'matam', city: 'Matam', isOfficialCatalog: true },
  { id: 'sch-20', name: 'Lycée Maciré Ba', type: 'Lycée', regionId: 'kedougou', city: 'Kédougou', isOfficialCatalog: true },
  { id: 'sch-21', name: 'Lycée de Sédhiou', type: 'Lycée', regionId: 'sedhiou', city: 'Sédhiou', isOfficialCatalog: true },
  { id: 'sch-22', name: 'Lycée de Louga', type: 'Lycée', regionId: 'louga', city: 'Louga', isOfficialCatalog: true },
  { id: 'sch-23', name: 'Lycée Babacar Cobar Ndao', type: 'Lycée', regionId: 'kaffrine', city: 'Kaffrine', isOfficialCatalog: true },
];

export const SCHOOL_LEVELS: { level: SchoolLevel; cycle: 'Collège' | 'Lycée'; classes: string[] }[] = [
  { level: '6ème', cycle: 'Collège', classes: ['6ème A', '6ème B', '6ème C'] },
  { level: '5ème', cycle: 'Collège', classes: ['5ème A', '5ème B', '5ème C'] },
  { level: '4ème', cycle: 'Collège', classes: ['4ème A', '4ème B', '4ème C'] },
  { level: '3ème', cycle: 'Collège', classes: ['3ème A', '3ème B', '3ème Prépa BFEM'] },
  { level: 'Seconde', cycle: 'Lycée', classes: ['2nde S', '2nde L', '2nde G'] },
  { level: 'Première', cycle: 'Lycée', classes: ['1ère S1', '1ère S2', '1ère L1', '1ère L2', '1ère G'] },
  { level: 'Terminale', cycle: 'Lycée', classes: ['Tle S1', 'Tle S2', 'Tle L1', 'Tle L2', "Tle L'", 'Tle G'] },
];

export const STUDENT_INTERESTS: string[] = [
  'Mathématiques & Sciences',
  'Littérature & Philosophie',
  'Informatique & Code',
  'Football',
  'Basketball',
  'Musique & Chant',
  'Préparation BAC / BFEM',
  'Langues étrangères',
  'Dessin & Arts visuels',
  'Entraide scolaire',
  'Débat & Éloquence',
  'Environnement & Citoyenneté',
];
