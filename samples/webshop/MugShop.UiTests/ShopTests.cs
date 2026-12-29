using OpenQA.Selenium;
using OpenQA.Selenium.Edge;
using OpenQA.Selenium.Support.UI;

namespace MugShop.UiTests;

public sealed class ShopTests : IDisposable
{
    private static readonly string BaseUrl =
        // A sablon portja gépenként más lehet: írd át, vagy add meg a SHOP_URL környezeti
        // változóban.
        Environment.GetEnvironmentVariable("SHOP_URL") ?? "https://localhost:56187";

    private readonly EdgeDriver driver;
    private readonly WebDriverWait wait;

    public ShopTests()
    {
        EdgeOptions options = new() { AcceptInsecureCertificates = true };
        // Kikapcsolja a Bootstrap áttűnéseit, így nem kattintunk mozgó elemre.
        options.AddArgument("--force-prefers-reduced-motion");
        driver = new EdgeDriver(options);
        driver.Manage().Window.Size = new System.Drawing.Size(1280, 1000);
        wait = new WebDriverWait(driver, TimeSpan.FromSeconds(10));
        // Az Angular újrarajzolhat egy elemet két lépés között: ilyenkor a várakozás újra próbálja.
        wait.IgnoreExceptionTypes(typeof(StaleElementReferenceException));
        driver.Navigate().GoToUrl(BaseUrl);
    }

    public void Dispose() => driver.Dispose();

    // ---- segédmetódusok ----

    // Megvárja, amíg az elem látszik és használható.
    private IWebElement Find(By by) => wait.Until(browser =>
        browser.FindElements(by).FirstOrDefault(element => element.Displayed && element.Enabled))!;

    private void WaitForText(By by, string expected) =>
        wait.Until(browser => browser.FindElements(by).Any(element => element.Text == expected));

    private void AddToCart(string productName)
    {
        Find(By.XPath($"//app-product-card[contains(., '{productName}')]//button")).Click();
    }

    private void GoToCheckout()
    {
        Find(By.CssSelector("app-navbar a[href='/cart']")).Click();
        Find(By.LinkText("Tovább a pénztárhoz")).Click();
        // Az űrlap akkor kész, amikor az összeg is látszik. Amit ennél előbb írnánk be, azt az első
        // frissítés törölhetné.
        Find(By.Id("total"));
    }

    // ---- tesztek ----

    [Fact]
    public void Search_WhileTyping_NarrowsList()
    {
        wait.Until(browser => browser.FindElements(By.TagName("app-product-card")).Count == 8);

        Find(By.Id("query")).SendKeys("zománc");

        wait.Until(browser => browser.FindElements(By.TagName("app-product-card")).Count == 2);
    }

    [Fact]
    public void Cart_AfterReload_KeepsQuantity()
    {
        AddToCart("Csíkos kerámiabögre");
        Find(By.CssSelector("app-navbar a[href='/cart']")).Click();

        IWebElement quantity = Find(By.CssSelector("app-cart-row input"));
        quantity.SendKeys(Keys.Control + "a");
        quantity.SendKeys("3" + Keys.Tab);
        WaitForText(By.CssSelector("app-navbar .badge"), "3");

        driver.Navigate().Refresh();

        Assert.Equal("3", Find(By.CssSelector("app-cart-row input")).GetDomProperty("value"));
    }

    [Fact]
    public void Checkout_InvalidPostalCode_ShowsMessage()
    {
        AddToCart("Pöttyös zománcbögre");
        GoToCheckout();

        Find(By.Id("postalCode")).SendKeys("310" + Keys.Tab);

        WaitForText(By.CssSelector("app-field-errors p"), "Négy számjegy legyen.");
    }

    [Fact]
    public void Purchase_WithCoupon_ShowsOrder()
    {
        AddToCart("Pöttyös zománcbögre");
        AddToCart("Fedeles utazóbögre");
        GoToCheckout();

        Find(By.Id("coupon")).SendKeys("tea10" + Keys.Enter);
        WaitForText(By.Id("total"), "10 922 Ft");

        Find(By.Id("customerName")).SendKeys("Teás Teri");
        Find(By.Id("email")).SendKeys("teri@example.com");
        Find(By.Id("postalCode")).SendKeys("3100");
        Find(By.Id("city")).SendKeys("Salgótarján");
        Find(By.Id("address")).SendKeys("Forrás út 4.");
        Find(By.CssSelector("button[type='submit']")).Click();

        WaitForText(By.TagName("h1"), "Köszönjük a rendelést!");
        Assert.Matches("^[A-Z2-9]{4}-[A-Z2-9]{4}$", Find(By.Id("order-code")).Text);
        Assert.EndsWith(driver.FindElement(By.Id("order-code")).Text, driver.Url);
    }
}
