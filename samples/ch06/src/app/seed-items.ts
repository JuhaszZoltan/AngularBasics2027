import { Item } from './item';

// Kezdőadat, amíg nincs szerver.
export const SEED_ITEMS: readonly Item[] = [
  {
    id: 1,
    name: 'Ütvefúró',
    description: 'Öt fúrószárral és oldalfogantyúval. A védőszemüveget hozd magaddal.',
    category: 'tool',
    deposit: 8000,
    borrowedUntil: null,
  },
  {
    id: 2,
    name: 'Kihúzható létra',
    description: 'Három részes alumíniumlétra, kihúzva hat méter.',
    category: 'tool',
    deposit: 6000,
    borrowedUntil: '2027-01-08T12:00:00Z',
  },
  {
    id: 3,
    name: 'Gofrisütő',
    description: 'Szív alakú gofrikat süt. Használat után csak nedves ruhával töröld át.',
    category: 'kitchen',
    deposit: 3000,
    borrowedUntil: null,
  },
  {
    id: 4,
    name: 'Óriásfazék (30 literes)',
    description: 'Fedővel és merőkanállal. Gulyáshoz, lekvárhoz, forró teához.',
    category: 'kitchen',
    deposit: 2500,
    borrowedUntil: null,
  },
  {
    id: 5,
    name: 'Négyszemélyes sátor',
    description: 'Két hálófülke, közte előtér. A cövekek külön zsákban vannak.',
    category: 'leisure',
    deposit: 12000,
    borrowedUntil: '2027-01-04T12:00:00Z',
  },
  {
    id: 6,
    name: 'Szánkó',
    description: 'Kétszemélyes faszánkó, új kötéllel. Ha esik a hó, gyorsan elkel.',
    category: 'leisure',
    deposit: 2000,
    borrowedUntil: null,
  },
  {
    id: 7,
    name: 'Projektor vászonnal',
    description: 'Full HD projektor, két méter széles vászonnal. HDMI-kábel jár hozzá.',
    category: 'party',
    deposit: 15000,
    borrowedUntil: null,
  },
  {
    id: 8,
    name: 'Mosható poharak (50 db)',
    description: 'Félliteres, újrahasználható poharak ládában. Elmosva hozd vissza őket.',
    category: 'party',
    deposit: 1500,
    borrowedUntil: null,
  },
];
