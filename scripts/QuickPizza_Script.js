import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Counter, Rate } from 'k6/metrics';
import { browser } from 'k6/browser';
import { getConfig, getRandomNumber } from '../utils/utils.js';
import { PoManager } from '../pages/poManager.js';

// Base URL of the QuickPizza API & custom metrics to track successful orders
const BASE_URL = 'https://quickpizza.grafana.com';
const successfulOrdersRate = new Rate('successful_orders_rate');
const successfulOrdersCount = new Counter('successful_orders_count');

// Load test configurations from external JSON file
const userData = JSON.parse(open('../data/user-data.json'));
const configs = JSON.parse(open('../configs/test-config.json'));
const testType = __ENV.TEST_TYPE;
// Get the test configuration based on the TEST_TYPE environment variable
const testConfig = getConfig(configs, testType);

// Test Options
export const options = {
    // configure the test to run in the cloud with specific project and test name
    cloud: {
        projectID: 6896937,
        name: 'QuickPizza E2E Test',
    },
    scenarios: {
        Browser: {
            executor: 'shared-iterations',
            exec: 'browserTest',
            vus: 2,
            iterations: 2,
            options: {
                browser: {
                    type: 'chromium',
                    headless: true
                }
            }
        },
        API: {
            executor: 'ramping-vus',
            exec: 'apiTest',
            stages: testConfig.stages
        }
    },
    thresholds: testConfig.thresholds
};

export function setup() {
    // Log the test type being executed
    console.log(`Running ${testType.toUpperCase()} test 🚀`);

    // Check if the server is reachable before starting the test
    const serverCheck = http.get(`${BASE_URL}/`);
    if (serverCheck.status !== 200) {
        throw new Error(`Server is not reachable. Status: ${serverCheck.status}`);
    }
}

export async function browserTest() {

    // Initialize the browser page and Page Object Manager
    const page = await browser.newPage();
    const poManager = new PoManager(page);
    const homePage = poManager.getHomePage();
    const loginPage = poManager.getLoginPage();

    // Navigate to the homepage
    await homePage.open(BASE_URL);
    const headerIsVisible = await homePage.assertHeaderIsVisible();
    check(headerIsVisible, {
        'Homepage is opened': (visible) => visible === true
    });

    // Navigate to the login page and perform login
    await homePage.clickOnLoginButton();
    await page.waitForTimeout(getRandomNumber(5000, 10000));
    await loginPage.login("default", "12345678");
    await page.waitForTimeout(getRandomNumber(2000, 5000));
    await loginPage.navigateToHomePage();
    const UserIsLoggedIn = await homePage.assertUserIsLoggedIn();
    check(UserIsLoggedIn, {
        'User is logged in': (loggedIn) => loggedIn === true
    });

    // Place an order and validate that it was placed successfully
    await page.waitForTimeout(getRandomNumber(5000, 10000));
    await homePage.clickOnPlaceOrderButton();
    const orderIsPlaced = await homePage.assertOrderIsPlaced();
    check(orderIsPlaced, {
        'Order is placed successfully': (placed) => placed === true
    });

    // Close the browser page after the test is complete
    await page.close();
}

export function apiTest() {

    // Variables
    let USERNAME = `${userData.username}_${Math.random().toString(36).substring(7)}`;
    let PASSWORD = userData.password;
    let userRegistered = false;
    let userLoggedIn = false;
    let token = null;
    let orderPlaced = false;
    let orderId = null;
    let orderRetrieved = false;

    // User Data Payload
    const userDataPayload = JSON.stringify({
        username: USERNAME,
        password: PASSWORD,
    });

    // Request Params
    const requestParams = {
        headers: {
            'Content-Type': 'application/json',
        }
    };

    // Simulate user think time before registration from 7 to 12 seconds
    sleep(getRandomNumber(7, 12));

    // Only perform registration and login in the first iteration
    if (__ITER === 0) {

        //////////////////////// User Registration \\\\\\\\\\\\\\\\\\\\\\\
        group('User Registration', function () {
            // Register a new user
            const registerResponse = http.post(`${BASE_URL}/api/users`, userDataPayload, requestParams);
            userRegistered = check(registerResponse, {
                'Register response status is 201': (r) => {
                    return r.status === 201
                }
            });
            // If registration fails, log the error
            if (!userRegistered) {
                console.error('User registration failed.', registerResponse.status, registerResponse.body);
            }
        });

        sleep(getRandomNumber(5, 10));

        //////////////////////// User Login \\\\\\\\\\\\\\\\\\\\\\\\\\
        group('User Login', function () {
            // Log in with the registered user credentials
            const loginResponse = http.post(`${BASE_URL}/api/users/token/login`, userDataPayload, requestParams);
            userLoggedIn = check(loginResponse, {
                'Login response status is 200': (r) => r.status === 200,
                'Login response has token': (r) => r.json('token') !== undefined
            });
            // if login succeeds, extract the token
            if (userLoggedIn) {
                token = loginResponse.json('token');
            } else {
                console.error('User login failed for user:', userData.username, loginResponse.status, loginResponse.body);
            }
        });

        sleep(getRandomNumber(10, 20));
    }

    //////////////////////// Order Management \\\\\\\\\\\\\\\\\\\\\\\\\\
    group('Order Management', function () {

        // Order Data
        const orderDataPayload = JSON.stringify({
            maxCaloriesPerSlice: 1000,
            mustBeVegetarian: true,
            excludedIngredients: [],
            excludedTools: [
                "Pizza cutter"
            ],
            maxNumberOfToppings: 9,
            minNumberOfToppings: 2,
            customName: `Order_${Math.random().toString(36).substring(7)}`
        });

        // Order Request Params
        const orderRequestParams = {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        };

        // Place a new pizza order
        const placeOrderResponse = http.post(`${BASE_URL}/api/pizza`, orderDataPayload, orderRequestParams);
        orderPlaced = check(placeOrderResponse, {
            'Order creation status is 200': (r) => r.status === 200,
            'Order response has id': (r) => r.json('pizza.id') !== undefined
        });
        // if order placement succeeds, extract the order ID and update metrics
        if (orderPlaced) {
            orderId = placeOrderResponse.json('pizza.id');
            successfulOrdersRate.add(1); // Increment the orders rate metric
            successfulOrdersCount.add(1); // Increment the successful orders counter
        } else {
            successfulOrdersRate.add(0);
            console.error('Order placement failed for user:', userData.username, 'Response:', placeOrderResponse.body);
        }

        sleep(getRandomNumber(5, 8));

        // Retrieve Order Request
        const retrieveOrderResponse = http.get(`${BASE_URL}/api/pizza/${orderId}`, orderRequestParams);
        orderRetrieved = check(retrieveOrderResponse, {
            'Retrieve order status is 200': (r) => r.status === 200,
            'Retrieve order response has correct id': (r) => r.json('id') === orderId
        });
        // If order retrieval fails, log the error
        if (!orderRetrieved) {
            console.error('Failed to retrieve order for id:', orderId, 'Response:', retrieveOrderResponse.body);
        }
    });

    // Simulate user think time before the next iteration from 60 to 120 seconds
    sleep(getRandomNumber(60, 120));
}