import { Builder, By, until } from 'selenium-webdriver';

const card = "//app-item-card[contains(., 'Gofrisütő')]";
const borrowButton = By.xpath(`${card}//button[contains(., 'Kölcsönveszem')]`);
const returnButton = By.xpath(`${card}//button[contains(., 'Visszahozták')]`);

// A Chrome-nak telepítve kell lennie, a hozzá való illesztőprogramot a Selenium letölti.
const driver = await new Builder().forBrowser('chrome').build();
try {
  await driver.manage().window().setRect({ width: 1200, height: 900 });
  await driver.get('http://localhost:4200');

  // Nem vár magától: minden lépésnél meg kell mondani, mire várjon.
  const button = await driver.wait(until.elementLocated(borrowButton), 5000);
  await button.click();

  await driver.wait(until.elementLocated(returnButton), 5000);
} finally {
  // Hiba esetén is bezárja a böngészőt.
  await driver.quit();
}
