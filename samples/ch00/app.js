// Az adat: ez az egyetlen hely, ahol a kamra állapota le van írva.
const items = [
  { name: 'Gofrisütő', free: true },
  { name: 'Szánkó', free: true },
];

const count = document.querySelector('#count');
const list = document.querySelector('#list');

// Kézi munka: az adat változása után nekünk kell átírni a képernyőt is.
function updateCount() {
  count.textContent = items.filter((item) => item.free).length;
}

for (const item of items) {
  const row = document.createElement('li');
  const button = document.createElement('button');

  button.textContent = 'Elviszem';
  // Egy kattintás három dolga: az adat, a gomb és a számláló. Ha az egyik kimarad, a képernyő
  // hazudik.
  button.addEventListener('click', () => {
    item.free = false;
    button.remove();
    updateCount();
  });

  row.append(item.name, ' ', button);
  list.append(row);
}

updateCount();
