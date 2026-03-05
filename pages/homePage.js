export class Homepage {

    ////////////////////////////// Constructor \\\\\\\\\\\\\\\\\\\\\\\\\\\\\\
    constructor(page) {
        this.page = page;
        this.loginButton = page.getByRole('link', { name: 'Login' });
        this.placeOrderButton = page.getByRole('button', { name: 'Pizza, Please!' });
        this.header = page.locator('h1');
        this.loveItButton = page.getByRole('button', { name: 'Love it!' });
        this.profileLink = page.getByRole('link', { name: 'Profile' });
    }

    ///////////////////////////////// Actions \\\\\\\\\\\\\\\\\\\\\\\\\\\\\\
    async open(url) {
        await this.page.goto(url);
    }

    async clickOnLoginButton() {
        await this.loginButton.click();
    }

    async clickOnPlaceOrderButton() {
        await this.placeOrderButton.click();
    }

    ////////////////////////////////// Validations \\\\\\\\\\\\\\\\\\\\\\\\\\\\\\
    async assertHeaderIsVisible() {
        await this.header.waitFor({ state: 'visible', timeout: 10000 });
        return await this.header.isVisible();
    }

    async assertUserIsLoggedIn() {
        await this.profileLink.waitFor({ state: 'visible', timeout: 10000 });
        return await this.profileLink.isVisible();
    }

    async assertOrderIsPlaced() {
        await this.loveItButton.waitFor({ state: 'visible', timeout: 10000 });
        return await this.loveItButton.isVisible();
    }
}