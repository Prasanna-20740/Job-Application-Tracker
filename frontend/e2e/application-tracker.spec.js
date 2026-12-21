import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';

const PASSWORD = 'TestPassword@123';

function createTestUser() {
  const id = randomUUID().slice(0, 8);

  return {
    name: `E2E User ${id}`,
    email: `e2e.${id}@example.com`,
    password: PASSWORD,
  };
}

async function registerUserThroughAPI(request, user) {
  const response = await request.post('/api/auth/register', {
    data: {
      username: user.name,
      email: user.email,
      password: user.password,
    },
  });

  expect(response.status()).toBe(201);
}

async function loginAsUser(page, user) {
  const auth = new AuthPage(page);

  await auth.openLogin();
  await auth.login(user.email, user.password);

  await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe('JobTrack Authentication', () => {
  test('Register a new USER account', async ({ page }) => {
    const auth = new AuthPage(page);
    const user = createTestUser();

    await auth.openRegistration();
    await auth.registerUser(user.name, user.email, user.password);

    await expect(page).toHaveURL(/\/login$/);
  });

  test('Login with an existing USER account', async ({
    page,
    request,
  }) => {
    const user = createTestUser();

    await registerUserThroughAPI(request, user);
    await loginAsUser(page, user);

    await expect(page).toHaveURL(/\/dashboard$/);
  });
});

test.describe('Job Application Management', () => {
  test.beforeEach(async ({ page, request }) => {
    const user = createTestUser();

    await registerUserThroughAPI(request, user);
    await loginAsUser(page, user);
  });

  test('Add a new job application', async ({ page }) => {
    const dashboard = new DashboardPage(page);
    const company = `E2E Company ${randomUUID().slice(0, 6)}`;

    await dashboard.addApplication(company, 'React Developer');

    await expect(
      dashboard.getApplicationCard(company),
    ).toBeVisible();
  });

  test('Create an application from LinkedIn job query parameters', async ({
    page,
  }) => {
    const company = `E2E LinkedIn ${randomUUID().slice(0, 6)}`;
    const role = 'Software Engineer (Full Stack)';
    const jobUrl = 'https://www.linkedin.com/jobs/view/4489738775/';
    const params = new URLSearchParams({
      role,
      company,
      job_url: jobUrl,
    });

    await page.goto(`/applications?${params.toString()}`);

    await expect(page.getByLabel('Company Name')).toHaveValue(company);
    await expect(page.getByLabel('Job Role')).toHaveValue(role);
    await expect(page.getByLabel('Application Status')).toHaveValue('APPLIED');
    await expect(page.getByLabel('Notes')).toHaveValue(`Job URL: ${jobUrl}`);

    const createRequest = page.waitForRequest(
      (request) =>
        request.method() === 'POST' &&
        request.url().endsWith('/api/applications'),
    );
    await page.getByRole('button', { name: 'Add Application' }).click();

    const request = await createRequest;
    expect(request.postDataJSON()).toMatchObject({
      company,
      role,
      status: 'APPLIED',
      notes: `Job URL: ${jobUrl}`,
    });
    await expect(page.getByText(company, { exact: true })).toBeVisible();
  });

  test('Update application status', async ({ page }) => {
    const dashboard = new DashboardPage(page);
    const company = `E2E Status ${randomUUID().slice(0, 6)}`;

    await dashboard.addApplication(company, 'Frontend Developer');

    const card = dashboard.getApplicationCard(company);
    await expect(card).toBeVisible();

    await dashboard.updateStatus(company, 'INTERVIEW');

    await expect(card).toContainText('INTERVIEW');
  });

  test('Delete an application', async ({ page }) => {
    const dashboard = new DashboardPage(page);
    const company = `E2E Delete ${randomUUID().slice(0, 6)}`;

    await dashboard.addApplication(company, 'Software Developer');

    const card = dashboard.getApplicationCard(company);
    await expect(card).toBeVisible();

    await dashboard.deleteApplication(company);

    await expect(card).toHaveCount(0);
  });
});
