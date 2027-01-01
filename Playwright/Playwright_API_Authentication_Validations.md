# Playwright API Authentication Testing – DummyJSON

## 1. Project overview

This practice project uses **Playwright Test with TypeScript** to test authentication APIs provided by DummyJSON.

**Base URL:** `https://dummyjson.com`

**Authentication endpoints:**

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/login` | Authenticate with username and password |
| GET | `/auth/me` | Retrieve the currently authenticated user's details |
| POST | `/auth/refresh` | Obtain refreshed access and refresh tokens |

> Security: Never commit passwords, access tokens, refresh tokens, API keys, or complete authentication responses to GitHub. Do not print token values in test logs or reports. If a real credential or token is exposed, rotate or invalidate it where possible.

---

## 2. Login API – valid credentials

### Request

**Method:** `POST`  
**Endpoint:** `/auth/login`

**Request body:**

```json
{
  "username": "emilys",
  "password": "emilyspass",
  "expiresInMins": 30
}
```

### Validations

| Validation | Expected result |
|---|---|
| HTTP status | `200` |
| `username` | `emilys` |
| `id` | `1` |
| `accessToken` | Present and truthy |
| `refreshToken` | Present and truthy |

### Example Playwright code

```typescript
const loginResponse = await request.post('/auth/login', {
    data: {
        username: 'emilys',
        password: 'emilyspass',
        expiresInMins: 30
    }
});

expect(loginResponse.status()).toBe(200);

const loginBody = await loginResponse.json();

expect(loginBody.username).toBe('emilys');
expect(loginBody.id).toBe(1);
expect(loginBody.accessToken).toBeTruthy();
expect(loginBody.refreshToken).toBeTruthy();
```

The `.json()` method parses the JSON response body into a JavaScript object.

---

## 3. GET current user – valid access token

### Objective

Verify that a user with a valid access token can retrieve their authenticated profile.

### Request

**Method:** `GET`  
**Endpoint:** `/auth/me`

**Authorization header:**

```text
Authorization: Bearer <accessToken>
```

### Validations

| Validation | Expected result |
|---|---|
| HTTP status | `200` |
| `username` | `emilys` |
| `id` | `1` |

### Example Playwright code

```typescript
const accessToken = loginBody.accessToken;

const userResponse = await request.get('/auth/me', {
    headers: {
        Authorization: `Bearer ${accessToken}`
    }
});

expect(userResponse.status()).toBe(200);

const userBody = await userResponse.json();

expect(userBody.username).toBe('emilys');
expect(userBody.id).toBe(1);
```

The access token is extracted from the login response and passed dynamically in the `Authorization` header. Do not hardcode a token.

---

## 4. GET current user – invalid access token

### Objective

Verify that the API rejects an invalid access token.

### Request

**Method:** `GET`  
**Endpoint:** `/auth/me`

**Authorization header:**

```text
Authorization: Bearer invalid_token_12345
```

### Validation

| Validation | Expected result |
|---|---|
| HTTP status | `401 Unauthorized` |

### Example Playwright code

```typescript
const userResponse = await request.get('/auth/me', {
    headers: {
        Authorization: 'Bearer invalid_token_12345'
    }
});

expect(userResponse.status()).toBe(401);
```

---

## 5. GET current user – missing access token

### Objective

Verify that the API rejects a request when the Authorization header is not provided.

### Request

**Method:** `GET`  
**Endpoint:** `/auth/me`

No Authorization header is sent.

### Validation

| Validation | Expected result |
|---|---|
| HTTP status | `401 Unauthorized` |

### Example Playwright code

```typescript
const userResponse = await request.get('/auth/me');

expect(userResponse.status()).toBe(401);
```

**Important:** Assert against `userResponse.status()`, not `userResponse` itself. `userResponse` is an APIResponse object; `.status()` returns the numeric HTTP status code.

---

## 6. Refresh access token

### Objective

Use the refresh token returned by login to request a new access token and refresh token.

### Request

**Method:** `POST`  
**Endpoint:** `/auth/refresh`

**Request body:**

```json
{
  "refreshToken": "<refreshToken-from-login>",
  "expiresInMins": 30
}
```

### Validations

| Validation | Expected result |
|---|---|
| HTTP status | `200` |
| `accessToken` | Present and truthy |
| `refreshToken` | Present and truthy |

### Example Playwright code

```typescript
const refreshToken = loginBody.refreshToken;

expect(refreshToken).toBeTruthy();

const refreshResponse = await request.post('/auth/refresh', {
    data: {
        refreshToken: refreshToken,
        expiresInMins: 30
    }
});

expect(refreshResponse.status()).toBe(200);

const refreshBody = await refreshResponse.json();

expect(refreshBody.accessToken).toBeTruthy();
expect(refreshBody.refreshToken).toBeTruthy();
```

### Important response-structure observation

The refresh endpoint response observed during this practice contained:

```json
{
  "accessToken": "<new-access-token>",
  "refreshToken": "<new-refresh-token>"
}
```

It did **not** contain `id` or `username`. Therefore, do not assert `refreshBody.id` or `refreshBody.username` unless the API's current response contract includes those fields.

This is an important API-testing lesson: inspect or consult the response contract before asserting properties. Different endpoints can return different response structures.

---

## 7. Validate the refreshed access token

### Objective

Verify that the new access token returned by `/auth/refresh` can authenticate a subsequent request to `/auth/me`.

### Example Playwright code

```typescript
const newAccessToken = refreshBody.accessToken;

const userResponse = await request.get('/auth/me', {
    headers: {
        Authorization: `Bearer ${newAccessToken}`
    }
});

expect(userResponse.status()).toBe(200);

const userBody = await userResponse.json();

expect(userBody.username).toBe('emilys');
expect(userBody.id).toBe(1);
```

This validates that the refreshed token is usable, rather than merely checking that the refresh endpoint returned a non-empty string.

---

## 8. Combined authentication flow example

The following is an illustrative example of how login, authenticated user retrieval, refresh, and refreshed-token verification can be grouped in one test. Negative scenarios are kept in separate tests so that each scenario is independently reported.

```typescript
import { test, expect } from '@playwright/test';

test('Login, retrieve user, refresh token and verify new token', async ({ request }) => {

    // 1. Login
    const loginResponse = await request.post('/auth/login', {
        data: {
            username: 'emilys',
            password: 'emilyspass',
            expiresInMins: 30
        }
    });

    expect(loginResponse.status()).toBe(200);

    const loginBody = await loginResponse.json();

    expect(loginBody.username).toBe('emilys');
    expect(loginBody.id).toBe(1);
    expect(loginBody.accessToken).toBeTruthy();
    expect(loginBody.refreshToken).toBeTruthy();

    // 2. Get user details with the access token
    const userResponse = await request.get('/auth/me', {
        headers: {
            Authorization: `Bearer ${loginBody.accessToken}`
        }
    });

    expect(userResponse.status()).toBe(200);

    const userBody = await userResponse.json();

    expect(userBody.username).toBe('emilys');
    expect(userBody.id).toBe(1);

    // 3. Refresh tokens
    const refreshResponse = await request.post('/auth/refresh', {
        data: {
            refreshToken: loginBody.refreshToken,
            expiresInMins: 30
        }
    });

    expect(refreshResponse.status()).toBe(200);

    const refreshBody = await refreshResponse.json();

    expect(refreshBody.accessToken).toBeTruthy();
    expect(refreshBody.refreshToken).toBeTruthy();

    // 4. Verify the new access token
    const refreshedUserResponse = await request.get('/auth/me', {
        headers: {
            Authorization: `Bearer ${refreshBody.accessToken}`
        }
    });

    expect(refreshedUserResponse.status()).toBe(200);

    const refreshedUserBody = await refreshedUserResponse.json();

    expect(refreshedUserBody.username).toBe('emilys');
    expect(refreshedUserBody.id).toBe(1);
});
```

---

## 9. Status code, status text and response body

| Concept | Playwright method | Return value / example |
|---|---|---|
| HTTP status code | `response.status()` | Number, e.g. `401` |
| HTTP status text | `response.statusText()` | String, e.g. `Unauthorized` |
| Parsed JSON response | `await response.json()` | JavaScript object |
| Response body as text | `await response.text()` | String |

Examples:

```typescript
expect(userResponse.status()).toBe(401);

console.log(userResponse.statusText());

const responseBody = await userResponse.json();

console.log(responseBody.message);
```

Status text can vary or be unavailable depending on the HTTP version and server. Status-code assertions are generally more reliable.

---

## 10. Useful JavaScript / TypeScript concepts

### `toBeTruthy()`

Checks that a value is truthy.

```typescript
expect(loginBody.accessToken).toBeTruthy();
```

This verifies that the access token is not an empty string, `null`, `undefined`, `0`, `false`, or `NaN`.

### `!!value`

Converts a value to a Boolean based on its truthiness.

```typescript
console.log(!!loginBody.accessToken);
```

This prints `true` if the token is a non-empty string, otherwise `false`. It does not reveal the token itself.

### `Object.keys()`

Returns an array of an object's own enumerable property names.

```typescript
console.log(Object.keys(refreshBody));
```

Useful for inspecting response structure without printing token values.

### `JSON.stringify()`

Converts a JavaScript value to a JSON string.

```typescript
JSON.stringify(responseBody, null, 2);
```

The third argument (`2`) formats the output with two-space indentation. Avoid stringifying and logging authentication responses because they may contain secrets.

---

## 11. Test execution commands

Run the authentication test file:

```bash
npx playwright test tests/login.spec.ts
```

Run all tests:

```bash
npx playwright test
```

Open the HTML report:

```bash
npx playwright show-report
```

---

## 12. Authentication test checklist

- [x] Login with valid credentials
- [x] Validate login status and user details
- [x] Validate access-token and refresh-token presence
- [x] Retrieve user details with a valid access token
- [x] Verify an invalid access token is rejected
- [x] Verify a missing access token is rejected
- [x] Refresh tokens using a refresh token
- [x] Validate the refresh response structure
- [x] Verify the refreshed access token works with `/auth/me`

---

## 13. Key takeaways

1. Use `request.post()` for POST API calls and `request.get()` for GET API calls.
2. Use `data` to send a JSON request body.
3. Use `headers` to send the Bearer access token.
4. Extract tokens dynamically from the login response.
5. Use `.status()` to validate the HTTP status code.
6. Use `.json()` to parse a JSON response body.
7. Validate the response structure based on the actual endpoint contract.
8. Keep positive and negative scenarios independently identifiable.
9. Never log or commit authentication tokens or passwords.

**Next framework improvements:** Base URL and environment configuration, reusable authentication logic, separate test data, response schema validation, and GitHub Actions CI/CD.
