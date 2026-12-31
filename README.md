# API Testing Practice – Postman Authentication

## Project Overview

This project demonstrates REST API testing using Postman with the DummyJSON public API.

The main objective is to understand and implement API authentication testing, response validation, environment variable management, cookie handling, and Git/GitHub version control.

**Base URL:** `https://dummyjson.com`

**Tool:** Postman

**Environment:** QA

**API Category:** Authentication

---

## Project Structure

```text
api-testing-practice/
│
└── Postman/
    │
    ├── Collections/
    │   └── DummyJSON-Authentication-API.postman_collection.json
    │
    └── Environments/
        └── QA-Environment.postman_environment.json
│
└── README.md
```

---

## 1. Postman Environment Configuration

Created a QA environment in Postman to manage reusable variables.

| Variable | Value |
|---|---|
| baseUrl | https://dummyjson.com |
| accessToken | Dynamically generated |
| refreshToken | Dynamically generated |

### Benefits of Environment Variables

- Avoid hardcoding URLs and tokens.
- Reuse variables across multiple API requests.
- Manage different environments such as QA, Stage, and Production.
- Automatically update authentication tokens.

---

## 2. API Requests Implemented

### API 01 – Login

**Endpoint:**

`POST /auth/login`

**Complete URL:**

`{{baseUrl}}/auth/login`

**Request Body:**

```json
{
    "username": "emilys",
    "password": "emilyspass",
    "expiresInMins": 30
}
```

**Expected Status Code:** 200 OK

**Validations:**

- Validate HTTP status code.
- Validate user ID.
- Validate username.
- Validate access token.
- Validate refresh token.
- Validate JSON response schema.
- Store access and refresh tokens in the QA environment.

**Post-response Script:**

```javascript
var response = pm.response.json();

pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

pm.test("Validate response fields", function () {
    pm.expect(response.id).to.be.a("number");
    pm.expect(response.username).to.be.a("string");
    pm.expect(response.accessToken).to.be.a("string");
    pm.expect(response.refreshToken).to.be.a("string");
});

var schema = {
    type: "object",
    required: [
        "id",
        "username",
        "accessToken",
        "refreshToken"
    ],
    properties: {
        id: { type: "number" },
        username: { type: "string" },
        accessToken: { type: "string" },
        refreshToken: { type: "string" }
    }
};

pm.test("JSON Schema validation", function () {
    pm.response.to.have.jsonSchema(schema);
});

pm.environment.set("accessToken", response.accessToken);
pm.environment.set("refreshToken", response.refreshToken);
```

---

### API 02 – Get Current User

**Endpoint:**

`GET /auth/me`

**Complete URL:**

`{{baseUrl}}/auth/me`

**Authentication:**

Bearer Token

**Token Variable:**

`{{accessToken}}`

**Expected Status Code:** 200 OK

**Validations:**

- Validate HTTP status code.
- Validate username.
- Validate user ID.
- Verify authenticated user details.

**Post-response Script:**

```javascript
var response = pm.response.json();

pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

pm.test("Validate username", function () {
    pm.expect(response.username).to.eql("emilys");
});

pm.test("Validate user ID", function () {
    pm.expect(response.id).to.eql(1);
});
```

---

### API 03 – Refresh Token

**Endpoint:**

`POST /auth/refresh`

**Complete URL:**

`{{baseUrl}}/auth/refresh`

**Request Body:**

```json
{
    "refreshToken": "{{refreshToken}}",
    "expiresInMins": 30
}
```

**Expected Status Code:** 200 OK

**Validations:**

- Validate HTTP status code.
- Validate access token.
- Validate refresh token.
- Update environment variables with the returned tokens.

**Post-response Script:**

```javascript
var response = pm.response.json();

pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

pm.test("Access token is present", function () {
    pm.expect(response.accessToken)
        .to.be.a("string").and.not.empty;
});

pm.test("Refresh token is present", function () {
    pm.expect(response.refreshToken)
        .to.be.a("string").and.not.empty;
});

pm.environment.set("accessToken", response.accessToken);
pm.environment.set("refreshToken", response.refreshToken);
```

---

## 3. Authentication Testing

Implemented both positive and negative authentication scenarios.

### Positive Authentication

- Login using valid credentials.
- Extract access and refresh tokens.
- Store tokens in the QA environment.
- Access protected API using Bearer Token.
- Verify authenticated user details.

### Negative Authentication

Tested the protected API using an invalid access token.

**Expected Status Code:** 401 Unauthorized

Example validation:

```javascript
pm.test("Invalid token returns 401", function () {
    pm.response.to.have.status(401);
});
```

### Authentication Mechanisms

Explored the difference between:

**Bearer Token Authentication**

The access token is passed through the Authorization header.

```http
Authorization: Bearer <access_token>
```

**Cookie-Based Authentication**

Authentication-related cookies can be sent through the Cookie header.

```http
Cookie: accessToken=<access_token>
```

Verified that the Get Current User API continued to work with Bearer Token authentication after clearing the authentication cookies.

---

## 4. Programmatic Cookie Management

Explored Postman's Cookie Jar API to clear cookies programmatically.

**Pre-request Script:**

```javascript
pm.cookies.jar().clear(
    "https://dummyjson.com",
    function (error) {
        if (error) {
            console.log("Cookie clearing failed:", error);
        } else {
            console.log("Cookies cleared successfully");
        }
    }
);
```

**Important:** Added `dummyjson.com` to the Postman Manage Cookies allowlist to enable programmatic cookie access.

This helped isolate Bearer Token authentication from cookie-based authentication.

---

## 5. Test Scenarios Covered

| Test Scenario | Expected Result |
|---|---|
| Login with valid credentials | 200 OK |
| Validate response data types | Pass |
| Validate JSON response schema | Pass |
| Get current user with valid token | 200 OK |
| Get current user without authentication cookies but with valid Bearer token | 200 OK |
| Get current user with invalid Bearer token | 401 Unauthorized |
| Refresh token request | 200 OK |
| Validate refreshed token fields | Pass |

---

## 6. Git and GitHub Version Control

Used Git to maintain the Postman collection and environment files in GitHub.

### Step 1 – Initialize Git

```bash
git init
```

### Step 2 – Check Git Status

```bash
git status
```

### Step 3 – Configure Git Username and Email

Configured Git identity.

```bash
git config --global user.name "YourGitHubUsername"

git config --global user.email "your-email@example.com"
```

Verify configuration:

```bash
git config --global user.name

git config --global user.email
```

Note: Git commit identity and GitHub authentication are separate.

### Step 4 – Stage Files

```bash
git add .
```

Verify staged files:

```bash
git status
```

### Step 5 – Commit Changes

```bash
git commit -m "Add Postman authentication API collection and QA environment"
```

### Step 6 – Configure GitHub Remote

Created a GitHub repository named:

`api-testing-practice`

Connected the local repository to GitHub:

```bash
git remote add origin https://github.com/YOUR_USERNAME/api-testing-practice.git
```

Verify remote configuration:

```bash
git remote -v
```

### Step 7 – Rename Branch to Main

```bash
git branch -M main
```

### Step 8 – Push Changes to GitHub

```bash
git push -u origin main
```

The `-u` option configures the upstream tracking branch for future pushes.

For subsequent changes:

```bash
git add .
git commit -m "Update Postman API tests"
git push
```

---

## 7. GitHub Authentication Troubleshooting

Encountered a GitHub HTTP 403 permission error because Git was authenticating with a different GitHub account.

**Resolution:**

1. Opened Windows Credential Manager.
2. Navigated to Windows Credentials.
3. Located the old GitHub credentials under Generic Credentials.
4. Removed the outdated GitHub credentials.
5. Signed in to the intended GitHub account through VS Code.
6. Retried the Git push command.
7. Successfully pushed the project to GitHub.

**Important:** Changing Git username and email does not change the account used to authenticate a push. The authenticated GitHub account must have write access to the repository.

---

## 8. Security Best Practices

- Never commit actual access tokens or refresh tokens.
- Never commit passwords or other sensitive credentials.
- Keep token values blank in the shared environment template.
- Avoid sharing sensitive values in screenshots or logs.
- Use GitHub Secrets for credentials in automated CI/CD workflows.
- Use separate environment configurations for QA, Stage, and Production.

---

## 9. Skills Practiced

- REST API Testing
- Postman Collections
- HTTP Methods and Status Codes
- Bearer Token Authentication
- Cookie-Based Authentication
- Positive and Negative API Testing
- JSON Response Validation
- JSON Schema Validation
- Postman Pre-request and Post-response Scripts
- Environment Variables
- Token Management
- Git and GitHub
- Version Control and Repository Management

---

## 10. Future Enhancements

- Automate API tests using Playwright with TypeScript.
- Add API test data management.
- Implement reusable API authentication fixtures.
- Integrate API tests with GitHub Actions.
- Generate automated test reports.
- Add regression and smoke test execution.

---

**Project:** API Testing Practice – Postman Authentication

**API Provider:** DummyJSON

**Repository:** `api-testing-practice`

**Purpose:** Hands-on learning and demonstration of API testing and version control practices.