import { test, expect } from '@playwright/test';
import dotenv from "dotenv";
import path from 'path';
//import fs from 'fs';
import { existsSync, readFileSync } from 'node:fs';


// 1. Environment configuration
console.log('Selected environment:', process.env.TEST_ENV);

const environment = process.env.TEST_ENV || 'qa';

// login.spec.ts is inside Playwright/tests.
// Go one folder up to Playwright and locate the environment file.
const envPath = path.resolve(
    __dirname,
    '..',
    `${environment}.env`
);

const result = dotenv.config({
    path: envPath,
    override: false
});

// Check whether the required variables are available.
if (
    !process.env.BASE_URL ||
    !process.env.USERNAME ||
    !process.env.PASSWORD
) {
    throw new Error(
        `Environment configuration failed for '${environment}'. ` +
        `Required variables BASE_URL, USERNAME and PASSWORD are missing.`
    );
}

// console.log(`Environment '${environment}' configured successfully.`);
// if (result.error) {
//    if (result.error) {
//     throw new Error(
//         `❌ Environment '${environment}' configuration failed. ` +
//         `Missing file: ${environment}.env. ` +
//         `Please create this file before running the tests.`
//     );
// }
// }

// console.log('Environment file:', envPath);
// console.log('Loaded variable names:', Object.keys(result.parsed ?? {}));
 const baseURL = process.env.BASE_URL;
    const userName = process.env.USERNAME;
    const passWord = process.env.PASSWORD;


test('Login API-valid credentials', async ({ request }) => {
    //1.Login API
    // const baseURL = process.env.BASE_URL;
    // const userName = process.env.USERNAME;
    // const passWord = process.env.PASSWORD;

    // console.log(`baseURL: ${baseURL} userName:${userName} password:${passWord}`)

    console.log(`baseURL: ${baseURL}`);
    console.log(`userName: ${userName}`);
    console.log(`password configured: ${!!passWord}`);

    if (!baseURL || !userName || !passWord) {
        throw new Error('Missing required environment variables. Check the selected .env file.');
    }
    const loginResponse = await request.post(`${baseURL}/auth/login`, {
        data: {
            username: userName,
            password: passWord,
            expiresInMins: 30
        }
    });
    expect(loginResponse.status()).toBe(200);
    const loginResponseBody = await loginResponse.json();
    //  console.log(loginResponseBody)
    expect(loginResponseBody.username).toBe('emilys');
    expect(loginResponseBody.id).toBe(1);
    expect(loginResponseBody.accessToken).toBeTruthy();
    expect(loginResponseBody.refreshToken).toBeTruthy();
    console.log('Username:', loginResponseBody.username);
    console.log('User ID:', loginResponseBody.id);
    console.log('Access token received:', !!loginResponseBody.accessToken);
    console.log('Refresh token received:', !!loginResponseBody.refreshToken);

    //2.Capture the access token
    const accessToken = loginResponseBody.accessToken;

    //3.Get the Authenticated user datils

    const userResponse = await request.get(
        '/auth/me', {
        headers: {
            Authorization: `Bearer ${accessToken}`
        }
    }
    )

    //step4:Validate user response
    expect(userResponse.status()).toBe(200);
    const userResponseBody = await userResponse.json();
    expect(userResponseBody.username).toBe('emilys')
    expect(userResponseBody.id).toBe(1)

});
test('get userDetails with invalid credentials', async ({ request }) => {
    //objective:Confirm that an unauthenticated or invalidly authenticated request cannot retrieve user details.

    const token = 'invalid token'

    const invalidResponse = await request.get(`${baseURL}/auth/me`,
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }

    )
    expect(invalidResponse.status()).toBe(401)

})

//get current user details with missing token
//objective:confirm that the request witout token won't be received user details,will throw 401 error
test('get user details without a token', async ({ request }) => {
    const invalidUserResponse = await request.get(`${baseURL}/auth/me`);
    //validate the status code
    expect(invalidUserResponse.status()).toBe(401)

    //validate the status text
    expect(invalidUserResponse.statusText()).toBe('Unauthorized');
    console.log(invalidUserResponse.statusText())

    //// Read response body
    const invalidUserResponseBody = await invalidUserResponse.json()  //response body--returns the response as a json object-response is parsed into a json object
    const responseText = await invalidUserResponse.text()  //response text {"message":"Access Token is required"} -returns the response to text
    console.log(invalidUserResponseBody.message) //Access Token is required
    console.log(responseText)


})

//objective: When an access token expires, the application can use a refresh token to obtain a new access token.
test('Refresh access token using refresh token', async ({ request }) => {

    // STEP 1: Login
    const loginResponse = await request.post(
        `${baseURL}/auth/login`,
        {
            data: {
                username: userName,
                password: passWord,
                expiresInMins: 30
            }
        }
    );

    expect(loginResponse.status()).toBe(200);

    const loginBody = await loginResponse.json();

    // STEP 2: Extract refresh token
    const refreshToken = loginBody.refreshToken;

    expect(refreshToken).toBeTruthy();

    // STEP 3: Call refresh API
    const refreshResponse = await request.post(
        `${baseURL}/auth/refresh`,
        {
            data: {
                refreshToken: refreshToken,
                expiresInMins: 30
            }
        }
    );

    // STEP 4: Validate refresh response
    expect(refreshResponse.status()).toBe(200);

    const refreshBody = await refreshResponse.json();
    // console.log(refreshBody)
    // console.log('Refresh API response:', JSON.stringify(refreshBody, null, 2));
    //console.log(`Refresh API response:${refreshBody}`)

    //// Validate token fields
    expect(refreshBody.accessToken).toBeTruthy();
    expect(refreshBody.refreshToken).toBeTruthy();

    // Validate response structure
    expect(refreshBody).toHaveProperty('accessToken');
    expect(refreshBody).toHaveProperty('refreshToken');


    //Objective: verify if the newly generated access token retreives the user data

    const newAccessToken = refreshBody.accessToken;

    const userResponse = await request.get(
        `${baseURL}/auth/me`,
        {
            headers: {
                Authorization: `Bearer ${newAccessToken}`
            }
        }
    );

    expect(userResponse.status()).toBe(200);

    const userBody = await userResponse.json();

    expect(userBody.username).toBe(userName);
    expect(userBody.id).toBe(1);


});