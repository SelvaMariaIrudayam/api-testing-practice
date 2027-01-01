# Playwright API Testing -- Environment Setup and Usage

This guide documents the environment setup used in the API
authentication practice project with **Playwright, TypeScript, Node.js,
and dotenv**.

## 1. Prerequisites

Install these tools:

-   **Node.js (LTS recommended)** -- includes npm.
-   **Visual Studio Code** -- editor.
-   **Git** -- source control.
-   **GitHub account and repository** -- to store the project.

Verify the installations from PowerShell:

``` powershell
node --version
npm --version
git --version
```

## 2. Project structure

The environment file is stored inside the `Playwright` folder. The test
is also inside that folder.

``` text
api-testing-practice/
│
├── .gitignore
├── package.json
├── package-lock.json
│
└── Playwright/
    ├── qa.env
    ├── package.json
    ├── package-lock.json
    ├── playwright.config.ts
    ├── tsconfig.json
    ├── Playwright_API_Authentication_Validations.md
    │
    └── tests/
        └── login.spec.ts
```

**Important:** The test code shown in this guide resolves the
environment file from the project root. Therefore, run the Playwright
command from:

``` powershell
C:\documents\api-testing-practice
```

If you run the test from a different working directory, update the
environment-file path accordingly.

## 3. Create the project and install packages

If starting a new project, create and enter the project folder:

``` powershell
mkdir api-testing-practice
cd api-testing-practice
npm init -y
```

Install Playwright Test, dotenv, and Node.js type definitions:

``` powershell
npm install --save-dev @playwright/test dotenv @types/node
```

Install the Playwright browser binaries if your project also runs
browser tests:

``` powershell
npx playwright install
```

For API-only tests using Playwright's `request` fixture, a browser
installation is not required to send API requests. The Playwright Test
package is still required.

Check installed packages:

``` powershell
npm list @playwright/test dotenv @types/node
```

If the project already has these dependencies, do not install them again
unnecessarily. Run `npm install` to restore dependencies from the
package manifest and lock file:

``` powershell
npm install
```

## 4. Create environment files

Create `Playwright/qa.env`:

``` env
BASE_URL=https://dummyjson.com
USERNAME=emilys
PASSWORD=emilyspass
```

Each line is a `KEY=value` pair. Avoid spaces around the equals sign.

You can create additional files for other environments, for example:

``` text
Playwright/
├── qa.env
├── staging.env
└── production.env
```

Use the appropriate base URL and credentials for each environment. Do
not put real production credentials in source control.

## 5. Load the environment file with dotenv

At the top of `Playwright/tests/login.spec.ts`, import the required
modules:

``` typescript
import { test, expect } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
```

Select the environment. If `TEST_ENV` is not set, the example defaults
to `qa`:

``` typescript
const environment = process.env.TEST_ENV || 'qa';
```

Build the path to the environment file. This version assumes the command
is run from the project root:

``` typescript
const envPath = path.resolve(
  process.cwd(),
  'Playwright',
  `${environment}.env`
);
```

Check that the file exists and load it:

``` typescript
if (!existsSync(envPath)) {
  throw new Error(`Environment file not found: ${envPath}`);
}

const result = dotenv.config({
  path: envPath,
  override: true
});

if (result.error) {
  throw result.error;
}

console.log('Environment file:', envPath);
console.log('Loaded variable names:', Object.keys(result.parsed ?? {}));
```

To inspect the file while troubleshooting, you can temporarily use:

``` typescript
const fileContent = readFileSync(envPath, 'utf8');
console.log('Environment file content:', fileContent);
```

**Do not keep this diagnostic logging in shared code.** It prints the
file contents, including credentials. Do not log passwords, access
tokens, or refresh tokens.

### What the path code does

-   `process.cwd()` returns the current working directory of the Node.js
    process.
-   `path.resolve()` creates an absolute file path.
-   `existsSync()` checks whether the file exists.
-   `readFileSync(envPath, 'utf8')` reads the file as UTF-8 text.
-   `dotenv.config()` parses the `KEY=value` lines and loads them into
    `process.env`.
-   `override: true` allows values in the selected `.env` file to
    replace existing environment variables with the same names.

## 6. Read and validate environment variables

Read the variables from `process.env` and check that they exist:

``` typescript
const baseURL = process.env.BASE_URL;
const userName = process.env.USERNAME;
const passWord = process.env.PASSWORD;

if (!baseURL || !userName || !passWord) {
  throw new Error('Missing required environment variables. Check the selected .env file.');
}
```

Do not print `passWord` to the terminal. For safe troubleshooting, you
can print whether it is configured:

``` typescript
console.log('Base URL:', baseURL);
console.log('Username configured:', Boolean(userName));
console.log('Password configured:', Boolean(passWord));
```

## 7. Example API login test using the environment values

Example `Playwright/tests/login.spec.ts`:

``` typescript
import { test, expect } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'node:path';
import { existsSync } from 'node:fs';

const environment = process.env.TEST_ENV || 'qa';

const envPath = path.resolve(
  process.cwd(),
  'Playwright',
  `${environment}.env`
);

if (!existsSync(envPath)) {
  throw new Error(`Environment file not found: ${envPath}`);
}

const result = dotenv.config({
  path: envPath,
  override: true
});

if (result.error) {
  throw result.error;
}

const baseURL = process.env.BASE_URL;
const userName = process.env.USERNAME;
const passWord = process.env.PASSWORD;

if (!baseURL || !userName || !passWord) {
  throw new Error('Missing required environment variables.');
}

test('Login API - valid credentials', async ({ request }) => {
  const loginResponse = await request.post(`${baseURL}/auth/login`, {
    data: {
      username: userName,
      password: passWord,
      expiresInMins: 30
    }
  });

  expect(loginResponse.status()).toBe(200);

  const responseBody = await loginResponse.json();

  expect(responseBody.username).toBe(userName);
  expect(responseBody.id).toBeTruthy();
  expect(responseBody.accessToken).toBeTruthy();
  expect(responseBody.refreshToken).toBeTruthy();

  console.log('Username:', responseBody.username);
  console.log('User ID:', responseBody.id);
  console.log('Access token received:', Boolean(responseBody.accessToken));
  console.log('Refresh token received:', Boolean(responseBody.refreshToken));
});
```

The example validates that the login response is successful and contains
the expected user and tokens. It deliberately logs only whether tokens
were returned, not their values.

## 8. Run tests

Run these commands from the project root:

Run all Playwright tests:

``` powershell
npx playwright test
```

Run one test file:

``` powershell
npx playwright test Playwright/tests/login.spec.ts
```

Run with a selected environment:

``` powershell
$env:TEST_ENV="qa"
npx playwright test Playwright/tests/login.spec.ts
```

For staging, if `Playwright/staging.env` exists:

``` powershell
$env:TEST_ENV="staging"
npx playwright test Playwright/tests/login.spec.ts
```

Clear the PowerShell variable when finished:

``` powershell
Remove-Item Env:TEST_ENV
```

Run in UI mode:

``` powershell
npx playwright test --ui
```

Run in debug mode:

``` powershell
npx playwright test --debug
```

Show the HTML report after a run:

``` powershell
npx playwright show-report
```

## 9. Useful npm and Playwright commands

  --------------------------------------------------------------------------------------------------
  Command                                                        Purpose
  -------------------------------------------------------------- -----------------------------------
  `npm init -y`                                                  Creates a default `package.json`.

  `npm install`                                                  Installs dependencies listed in the
                                                                 package manifest.

  `npm install --save-dev @playwright/test dotenv @types/node`   Installs the required development
                                                                 packages.

  `npm list`                                                     Displays installed packages.

  `npm outdated`                                                 Checks for outdated packages.

  `npm update`                                                   Updates packages within the allowed
                                                                 version ranges.

  `npx playwright --version`                                     Displays the Playwright version.

  `npx playwright test`                                          Runs all discovered tests.

  `npx playwright test --list`                                   Lists discovered tests without
                                                                 running them.

  `npx playwright test --headed`                                 Runs browser tests with a visible
                                                                 browser.

  `npx playwright test --ui`                                     Opens Playwright UI mode.

  `npx playwright test --debug`                                  Runs tests in debug mode.

  `npx playwright show-report`                                   Opens the HTML test report.

  `npm uninstall <package>`                                      Removes a package.
  --------------------------------------------------------------------------------------------------

## 10. Configure package.json scripts

You can add scripts to the `scripts` section of the package.json used to
run the tests:

``` json
{
  "scripts": {
    "test": "playwright test",
    "test:ui": "playwright test --ui",
    "test:debug": "playwright test --debug",
    "test:report": "playwright show-report"
  }
}
```

Then run:

``` powershell
npm test
npm run test:ui
npm run test:debug
npm run test:report
```

Make sure the commands are run from the directory containing the
`package.json` whose scripts you updated. If you use the root
`package.json`, the test path and environment path should be based on
the root working directory as shown in this guide.

## 11. Git and GitHub commands

Run Git commands from the repository root:

``` powershell
git status
git add .
git status
git diff --cached --check
git commit -m "Add API authentication tests with environment configuration"
git push origin main
```

Useful commands:

``` powershell
git log -1 --oneline
git branch
git remote -v
git pull
```

### Protect environment files

Add these rules to the root `.gitignore`:

``` gitignore
# Dependencies
node_modules/

# Playwright output
test-results/
playwright-report/
Playwright/test-results/
Playwright/playwright-report/

# Environment files
*.env
```

You can commit an example template that contains no secrets, such as
`Playwright/.env.example`:

``` env
BASE_URL=
USERNAME=
PASSWORD=
```

Check that the real QA file is ignored:

``` powershell
git check-ignore -v Playwright/qa.env
```

Check whether Git is already tracking it:

``` powershell
git ls-files Playwright/qa.env
```

If the file was previously tracked, `.gitignore` alone will not untrack
it. Remove it from Git's index while keeping the local file:

``` powershell
git rm --cached Playwright/qa.env
```

Then commit the removal. If real credentials were ever pushed to a
public or shared repository, rotate those credentials; removing the file
in a later commit does not erase the earlier Git history.

## 12. Troubleshooting

### Error: `ENOENT: no such file or directory`

**Cause:** Node.js cannot find the environment file at the resolved
path.

Check the current directory and resolved file path:

``` typescript
console.log('Current directory:', process.cwd());
console.log('Environment file path:', envPath);
console.log('File exists:', existsSync(envPath));
```

Confirm that `qa.env` is in `api-testing-practice/Playwright/` when
using the path in this guide.

### Error: `process` or `node:fs` type definitions not found

Install Node.js type definitions:

``` powershell
npm install --save-dev @types/node
```

Check that the `tsconfig.json` includes Node types if your project
explicitly restricts the available types. For example:

``` json
{
  "compilerOptions": {
    "types": ["node"]
  }
}
```

If you also need Playwright's test types in that TypeScript project,
include them as appropriate:

``` json
{
  "compilerOptions": {
    "types": ["node", "@playwright/test"]
  }
}
```

Do not replace an existing `tsconfig.json` blindly; merge the relevant
setting into the existing configuration.

### dotenv reports zero variables

Check:

1.  The resolved path points to the correct file.
2.  The file contains `KEY=value` lines.
3.  The file is saved.
4.  The variable names match the names used in `process.env`.

Example:

``` env
BASE_URL=https://dummyjson.com
USERNAME=emilys
PASSWORD=emilyspass
```

### Environment values are undefined

Make sure `dotenv.config()` runs before reading `process.env` and that
the selected environment file exists. Also verify that `TEST_ENV`
selects the expected filename.

## 13. Quick workflow summary

For the current project:

``` powershell
# 1. Go to the repository root
cd C:\documents\api-testing-practice

# 2. Install dependencies
npm install

# 3. Select QA
$env:TEST_ENV="qa"

# 4. Run the login API test
npx playwright test Playwright/tests/login.spec.ts

# 5. Review the Git changes
git status

# 6. Commit and push code changes when ready
git add .
git diff --cached --check
git commit -m "Describe your change"
git push origin main
```

**Security reminder:** Keep real `.env` files, passwords, access tokens,
and refresh tokens out of GitHub. Use GitHub Actions Secrets or another
secure secret store for CI/CD credentials.
