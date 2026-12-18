export class AuthPage {
  constructor(page) {
    this.page = page;

    // Registration selectors
    this.fullName = page.locator('#user-reg-name');
    this.registerEmail = page.locator('#user-reg-email');
    this.registerPassword = page.locator('#user-reg-password');
    this.confirmPassword = page.locator('#user-reg-confirm');
    this.createAccountButton = page.getByRole('button', {
      name: 'Create Account',
    });

    // Login selectors
    this.loginEmail = page.locator('#email');
    this.loginPassword = page.locator('#password');
    this.signInButton = page.getByRole('button', {
      name: 'Sign in',
    });
  }

  async openRegistration() {
    await this.page.goto('/register');
  }

  async registerUser(name, email, password) {
    await this.fullName.fill(name);
    await this.registerEmail.fill(email);
    await this.registerPassword.fill(password);
    await this.confirmPassword.fill(password);
    await this.createAccountButton.click();
  }

  async openLogin() {
    await this.page.goto('/login');
  }

  async login(email, password) {
    await this.loginEmail.fill(email);
    await this.loginPassword.fill(password);
    await this.signInButton.click();
  }
}
