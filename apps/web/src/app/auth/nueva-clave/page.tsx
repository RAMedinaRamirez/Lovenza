'use client';
import { useActionState } from 'react';
import { updatePassword } from '@/app/(auth)/actions';
import { Alert, Field, SubmitButton } from '@/components/form-bits';

export default function NewPasswordPage() {
  const [state, action] = useActionState(updatePassword, {});
  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 px-4 py-16">
      <h1 className="font-display text-3xl">Nueva contraseña</h1>
      <form action={action} className="flex flex-col gap-4">
        {state.error && <Alert>{state.error}</Alert>}
        <Field label="Nueva contraseña" name="password" error={state.fieldErrors?.password}>
          <input id="password" name="password" type="password" autoComplete="new-password" required className="input" />
        </Field>
        <SubmitButton>Guardar contraseña</SubmitButton>
      </form>
    </main>
  );
}
