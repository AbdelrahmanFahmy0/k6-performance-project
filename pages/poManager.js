import { Homepage } from './homePage.js';
import { LoginPage } from './loginPage.js';

export class PoManager {

    //////////////////////////////// Constructor \\\\\\\\\\\\\\\\\\\\\\\\\\\\\\
    constructor(page) {
        this.page = page;
        this.homePage = new Homepage(page);
        this.loginPage = new LoginPage(page);
    }

    //////////////////////////////// Actions \\\\\\\\\\\\\\\\\\\\\\\\\\\\\\
    getHomePage() {
        return this.homePage;
    }

    getLoginPage() {
        return this.loginPage;
    }
}