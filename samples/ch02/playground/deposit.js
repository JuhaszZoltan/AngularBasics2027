function totalDeposit(items) {
  let total = 0;

  for (const item of items) {
    total += item.deposit;
  }

  return total;
}

const items = [
  { name: 'Ütvefúró', deposit: 8000 },
  // Két szándékos hiba: itt szöveg áll szám helyett…
  { name: 'Gofrisütő', deposit: '3000' },
  // …itt pedig elgépelt a mező neve. A JavaScript egyikre sem szól.
  { name: 'Szánkó', depsit: 2000 },
];

console.log(totalDeposit(items));
