/**
 * Get test configuration by test type name
 * @param {Object} configs - The configs object containing test configurations
 * @param {string} testType - The test type name to retrieve
 * @returns {Object} The test configuration for the specified type
 */
export function getConfig(configs, testType) {
    const testConfig = configs[testType];
    if (!testConfig) {
        throw new Error(`Test config for type '${testType}' is not found.`);
    }
    return testConfig;
}

/**
 * Generate a random number between min and max (inclusive)
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @returns {number} Random number between min and max
 */
export function getRandomNumber(min, max) {
    return Math.random() * (max - min) + min;
}