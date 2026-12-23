# Test Setup in Phoenix

* [Introduction](#introduction)
* [Unit Tests in Phoenix](#unit-tests-in-phoenix)
  * [Unit Test Syntax in Jest Example](#unit-test-syntax-in-jest-example)
  * [Jest Configuration](#jest-configuration)
* [E2E Tests in Phoenix](#e2e-tests-in-phoenix)
  * [E2E Test Syntax in Cypress Example](#e2e-test-syntax-in-cypress-example)
  * [Cypress Configuration](#cypress-configuration)
* [Running tests locally](#running-the-tests-locally)
* [Fixing problems](#fixing-problems)

## Introduction

Phoenix has 2 types of tests: [unit tests](https://en.wikipedia.org/wiki/Unit_testing) and [end-to-end tests](https://www.browserstack.com/guide/end-to-end-testing). In essence, Unit tests are written to test individual components of the project which includes the [phoenix-event-display](https://github.com/HSF/phoenix/blob/main/packages/phoenix-event-display/README.md) library and the Angular components used by the Phoenix application inside [phoenix-ng](https://github.com/HSF/phoenix/tree/main/packages/phoenix-ng/) package, while the end-to-end tests are used to test user interactions with the [Phoenix application](https://github.com/HSF/phoenix/blob/main/packages/phoenix-ng/projects/phoenix-app/).

## Unit Tests in Phoenix

While writing unit tests, we make sure to follow these practices:

1. We focus on testing the functionality of the underlying code and not on the code coverage. We believe code coverage is achieved as a by-product of writing good tests. Unit tests are not written to reach a certain code coverage percentage, they are written to test the behavior of a unit (class, function, etc). If we test the behaviors properly, we will automatically have high code coverage.
2. We try not to duplicate implementation logic in the tests as errors may repeat if our tests mirror the implementation logic.
3. We try to keep the tests as simple as possible and you can find them ending with the extension `.test.ts`. We try to avoid using complex logic in the tests as it may be difficult to debug and maintain.
4. We try to keep the tests as readable as possible. We use the `it('<should work as expected>', () => {})` syntax to write the description of a test and make sure that it is clear enough as to what is being tested. Inside the test cases, you can use either the [AAA (Arrange, Act, Assert)](https://automationpanda.com/2020/07/07/arrange-act-assert-a-pattern-for-writing-good-tests/) or [GWT (Given, When, Then)](https://martinfowler.com/bliki/GivenWhenThen.html) pattern to clearly define the phases of your test case. We should test "what" the function does instead of "how" it does it.  
5. We have to make sure that the tests are deterministic and not flaky. Flaky tests are tests that fail intermittently and are difficult to debug, i.e., the tests we write should always present the same behavior. For this, each test case has to be isolated and independent of the other test cases.
6. Since Phoenix uses `WebGLRenderer` extensively, we make sure to mock it whenever we are using it inside our tests. This is because [WebGLRenderer](https://threejs.org/docs/#api/en/renderers/WebGLRenderer) is not supported by [jsdom](https://jestjs.io/docs/configuration#testenvironment-string) due to non-availability of `WebGLContext` in Node.js and the browserless nature of `jsdom` and hence, we mock it using our custom helper [`webgl-mock.ts`](https://github.com/HSF/phoenix/blob/main/packages/phoenix-event-display/src/tests/helpers/webgl-mock.ts). 
7. The code we are supposed to test should not be mocked. We should mock the code that is not supposed to be tested. For example, if we are testing the `EventDisplay` class, we should not mock the `EventDisplay` class, but we should mock the `WebGLRenderer` class as it is not supposed to be tested in this case. 
8. `Constants` are not tested separately. Testing the code that uses those constants should be sufficient. `Types` are not tested as they don't contain any logic that has to be tested.
9. We should avoid having assertions that have nothing to do with the test case and the code to be tested. Proper usage of assertions is important to make sure that the test case is testing just the right thing. For example, if we are testing a function that returns a [Group](https://threejs.org/docs/#api/en/objects/Group), we can check if the correct objects exist inside it. And then we can check if the objects are instances of the correct class and have the correct properties, etc.
10. `toBeTruthy` and `toBe(true)` are not the same. `toBeTruthy` checks if the value is truthy, i.e., it checks if the value is not `null`, `undefined`, `0`, `false`, `NaN`, or an empty string. `toBe(true)` checks if the value is exactly `true` as it calls `Object.is` to compare values. Make sure to do the [Setup and Teardown](https://jestjs.io/docs/setup-teardown) of the test cases properly. For example, if we are testing a function that adds an object to a list, we should make sure to remove the object from the list after the test case is executed. This is because the test cases are executed in parallel and if we don't remove the object from the list, it may affect the other test cases.
11. To debug when the tests fail, just check the console for the `expected` and `actual` values as Jest provides rich context. If the values are not what you expect, you can use the `console.log` statements to debug the code as well. 

### Unit Test Syntax in Jest Example

```
describe('ClassName', () => {
  it('should create an instance', () => {
    const className = new ClassName();
    expect(className).toBeTruthy();
  });
});
```

Some simple examples of unit tests written in TypeScript using Jest:
- [info-logger.test.ts](https://github.com/HSF/phoenix/blob/main/packages/phoenix-event-display/src/tests/helpers/info-logger.test.ts)
- [file-explorer.component.test.ts](https://github.com/HSF/phoenix/blob/main/packages/phoenix-ng/projects/phoenix-ui-components/lib/components/file-explorer/file-explorer.component.test.ts)

### Jest Configuration

The configuration file for Jest inside `phoenix-event-display` is [jest.conf.js](https://github.com/HSF/phoenix/blob/main/packages/phoenix-event-display/configs/jest.conf.js) and the configuration file for Jest inside `phoenix-ng` is [jest.conf.js](https://github.com/HSF/phoenix/blob/main/packages/phoenix-ng/jest.config.js). Both require slightly different configurations so we decided not to merge them. 

To learn more about Jest and related documentation, we recommend you check out the following links:
- [Jest Docs](https://jestjs.io/docs/getting-started)
- [Jest API](https://jestjs.io/docs/api)

## E2E Tests in Phoenix

While writing end-to-end tests, we make sure to follow these practices:

1. Each event display has a test that it loads its detector and an event. The user-specific scenarios are tested on `/cms`.
2. We check what is on the canvas through the three.js scene and not with screenshots, because the rendered image depends on the machine. `cy.scene()` gives the scene, and `countVisible` and `cameraPosition` in [support/scene.ts](https://github.com/HSF/phoenix/blob/main/packages/phoenix-ng/projects/phoenix-app/cypress/support/scene.ts) help to check what is shown and from where.
3. We avoid using common classes like `.btn-primary` to access an element as it may change in the future if someone introduces a new button and the test will immediately break. We should either find a more suitable selector that will not change or add `data-testid` attribute to elements so that they can be queried in tests individually.
4. Most of the tests inside the `CMSComponent` are written while thinking about the most common workflows that a user will go through while browsing the Phoenix app.
5. We make sure to run and debug the e2e tests locally in the browser provided by Cypress (via `yarn e2e:open`) as it helps us to know the reason of failure in a better way. 
6. Both in the case of unit tests and the e2e tests, we avoid using timeouts as much as possible. Cypress retries an assertion in `should` until it passes, so there is usually no need for `cy.wait`.

### End-to-End Test Syntax in Cypress Example

```ts
import { countVisible } from '../support/scene';

describe('CMS', () => {
  it('should show an event', () => {
    // Opens the page and waits until everything is loaded
    cy.visitDisplay('/cms');
    cy.scene().should((scene) => {
      expect(countVisible(scene, 'EventData')).to.be.greaterThan(0);
    });
  });
});
```

### Cypress Configuration

The configuration file for e2e tests is [cypress.config.ts](https://github.com/HSF/phoenix/blob/main/packages/phoenix-ng/cypress.config.ts). More examples of e2e tests can be found inside the [phoenix-app/cypress](https://github.com/HSF/phoenix/tree/main/packages/phoenix-ng/projects/phoenix-app/cypress) folder and we recommend you to check out the [official Cypress documentation](https://docs.cypress.io/guides/overview/why-cypress) as it is quite fantastic and more than enough to get started with Cypress.


# Running the tests locally

Ideally you test locally before pushing a PR. You can do this with e.g:
```
yarn test:ci
```
(please note you will need to have `jest` installed locally for this to work)

The end-to-end tests need a running app. Start it with `yarn start`, and then run this in `packages/phoenix-ng`:
```
yarn e2e
```
Use `yarn e2e:open` to run and debug them in the Cypress app. The `/cms` tests need an internet connection because the CMS geometry is loaded from `root.cern`.

## Coverage of the end-to-end tests

The end-to-end tests can record which code of `phoenix-event-display` they run. This includes the rendering code, which is hard to run in the unit tests. Build the library with coverage, and then start the app in the same way as `yarn start` does:
```
yarn workspace phoenix-event-display build:coverage
yarn workspace phoenix-ng start
```
With the app running, run this in another terminal:
```
yarn workspace phoenix-ng e2e:coverage
```
The report is written to `packages/phoenix-event-display/coverage-e2e/index.html`. To get back to the normal build, run `yarn workspace phoenix-event-display tsc:build`.

# Fixing problems
If you see issues, either in the CI or from your local tests (see above), then follow these tips to help solve the problems.

## Failures in documentation coverage
We currently fail the CI if the documentation coverage drops below 100%. If this happens, the easiest way to find the undocumentation code is to run `compodoc` locally, _without_ the coverage requirement. i.e. do:
```
cd packages/phoenix-event-display
yarn compodoc -p configs/compodoc.conf.json
```
Now you can look in `documentation` and see which code is not fully documented.
Once you have fixed it, you can check the CI would succeed with:
```
# From the root directory
yarn docs:coverage
```

## Failures in linting 

If you see errors like:
```
10:43  error  Insert `,`  prettier/prettier
```
Then firstly, you should be able to spot them locally by running:
```sh
yarn lint
```
and you can automatically fix them with:
```sh
yarn lint:fix
```
(obviously you will then need to commit and push the fixes).

## Pull request preview deployments

Every pull request gets a preview of the app deployed to
`http://phoenix-pr-<number>.surge.sh`, and a bot comment on the PR links to it.

This is done by two workflows rather than one. GitHub deliberately withholds
secrets from workflows triggered by a pull request from a fork, so the surge
credentials are not available while the PR is being built - a fork's code is
unreviewed, and giving it the token would let any contributor steal it.

So the work is split:

- `.github/workflows/main.yml` (`phoenix-ci`) builds the app and uploads the
  result as a `pr-preview` artifact. It has no access to the secrets.
- `.github/workflows/deploy-preview.yml` then runs on `workflow_run`, in the
  trusted context of this repository, downloads that artifact and deploys it.
  It never checks out or runs the pull request's code.

Two consequences worth knowing:

- Changes to `deploy-preview.yml` only take effect once they are merged into
  `main`, because `workflow_run` workflows are always taken from the default
  branch. You cannot fully test a change to it from a pull request.
- The preview appears a little after the CI run finishes, since it is a
  separate workflow that starts once `phoenix-ci` completes.
