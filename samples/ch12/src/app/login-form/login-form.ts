import { Component, inject, input, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { AuthStore, Credentials } from '../auth-store';
import { describeError } from '../describe-error';
import { FieldErrors } from '../field-errors/field-errors';

@Component({
  imports: [FieldErrors, FormField, FormRoot],
  selector: 'app-login-form',
  styleUrl: './login-form.css',
  templateUrl: './login-form.html',
})
export class LoginForm {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  // A cím ?returnUrl=… részéből jön: ide megyünk tovább belépés után.
  readonly returnUrl = input<string>();

  protected readonly user = this.auth.user;
  protected readonly message = signal<string | null>(null);

  private readonly model = signal<Credentials>({ userName: '', password: '' });

  protected readonly loginForm = form(
    this.model,
    (path) => {
      required(path.userName, { message: 'Add meg a felhasználóneved.' });
      required(path.password, { message: 'Add meg a jelszavad.' });
    },
    {
      submission: {
        action: async () => {
          this.message.set(null);

          try {
            // Rossz jelszónál itt kivétel keletkezik, és a navigáció elmarad.
            await this.auth.logIn(this.model());
            await this.router.navigateByUrl(this.returnUrl() ?? '/');
          } catch (error) {
            this.message.set(describeError(error));
          }
        },
      },
    },
  );
}
