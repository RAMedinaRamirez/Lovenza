'use client';
import { useActionState } from 'react';
import { requestPasswordReset } from '../actions';
import { Alert, Field, SubmitButton } from '@/components/form-bits';

export default function ResetPage() {
  const [state, action] = useActionState(requestPasswordReset, {});
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl">Recupera tu contraseña</h1>
      {state.ok ? <Alert kind="ok">Si el correo existe, te enviamos un enlace para cambiar la contraseña.</Alert> : (
        <form action={action} className="flex flex-col gap-4">
          {state.error && <Alert>{state.error}</Alert>}
          <Field label="Correo electrónico" name="email"><input id="email" name="email" type="email" required className="input" /></Field>
          <SubmitButton>Enviar enlace</SubmitButton>
        </form>
      )}
    </div>
  );
}
