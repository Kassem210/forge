# Forgd email templates

Paste these into **Supabase → Authentication → Emails → Templates**. For each template, set the **Subject** and replace the **Body** with the file's contents.

| Supabase template | Subject | File |
|---|---|---|
| Confirm signup | Confirm your email to apply to Forgd | `confirm-signup.html` |
| Invite user | You're invited to Forgd Society | `invite-user.html` |
| Magic link | Your Forgd login link | `magic-link.html` |
| Change email address | Confirm your new email for Forgd | `change-email.html` |
| Reset password | Reset your Forgd password | `reset-password.html` |
| Reauthentication | Your Forgd verification code | `reauthentication.html` |

The logo loads from the live site (`icons/icon-192.png`). Keep the `{{ .ConfirmationURL }}`, `{{ .Token }}`, `{{ .Email }}` and `{{ .NewEmail }}` placeholders exactly as written: Supabase fills them in.
