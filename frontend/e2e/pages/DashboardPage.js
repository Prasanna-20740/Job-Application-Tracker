export class DashboardPage {
  constructor(page) {
    this.page = page;

    this.addApplicationButton = page
      .getByRole('button', { name: 'Add Application' })
      .first();

    this.dialog = page.getByRole('dialog');

    this.company = page.locator('#company');
    this.role = page.locator('#role');
    this.status = page.locator('#status');
    this.date = page.locator('#date');
    this.notes = page.locator('#notes');

    this.submitApplicationButton = this.dialog
      .getByRole('button', { name: 'Add Application' });

    this.applicationCards = page.locator('article');
  }

  async openDashboard() {
    await this.page.goto('/dashboard');
  }

  async addApplication(company, role) {
    await this.addApplicationButton.click();

    await this.dialog.waitFor({ state: 'visible' });
    await this.company.waitFor({ state: 'visible' });
    await this.company.fill(company);
    await this.role.fill(role);

    const [response] = await Promise.all([
      this.page.waitForResponse(
        (res) =>
          res.url().includes('/api/applications') &&
          res.request().method() === 'POST',
        { timeout: 30000 },
      ),
      this.submitApplicationButton.click(),
    ]);

    if (response.status() !== 201) {
      const body = await response.text().catch(() => '');
      throw new Error(
        `POST /api/applications failed with status ${response.status()}: ${body}`,
      );
    }

    await this.dialog.waitFor({ state: 'hidden', timeout: 15000 });
  }

  getApplicationCard(company) {
    return this.applicationCards.filter({
      has: this.page.getByRole('heading', {
        name: company,
        exact: true,
      }),
    });
  }

  async updateStatus(company, newStatus) {
    const card = this.getApplicationCard(company);

    await card.getByRole('combobox').click();

    await this.page.getByRole('option', {
      name: newStatus.replaceAll('_', ' '),
      exact: true,
    }).click();
  }

  async deleteApplication(company) {
    const card = this.getApplicationCard(company);

    this.page.once('dialog', (dialog) => dialog.accept());

    await card.getByRole('button', {
      name: `Delete ${company} application`,
    }).click();
  }
}
