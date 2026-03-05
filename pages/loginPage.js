export class LoginPage {

    ////////////////////////////// Constructor \\\\\\\\\\\\\\\\\\\\\\\\\\\\\\
    constructor(page) {
        this.page = page;
        this.username = page.locator('#username');
        this.password = page.locator('#password');
        this.loginButton = page.locator('form > button');
        this.homePageLink = page.getByRole('link', { name: 'Back to main page' });
    }

    ///////////////////////////////// Actions \\\\\\\\\\\\\\\\\\\\\\\\\\\\\\
    async login(username, password) {
        await this.username.fill(username);
        await this.password.fill(password);
        await this.loginButton.click();
    }

    async navigateToHomePage() {
        await this.homePageLink.click();
    }
}