'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import { signIn } from '../actions';
import { Alert, Field, SubmitButton } from '@/components/form-bits';

export function LoginForm({ next, labels }: { next?: string; labels: Record<string, string> }) {
  const [state, action] = useActionState(signIn, {});
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next ?? ''} />
      {state.error && <Alert>{state.error}</Alert>}
      <Field label={labels.email} name="email"><input id="email" name="email" type="email" autoComplete="email" required className="input" /></Field>
      <Field label={labels.password} name="password"><input id="password" name="password" type="password" autoComplete="current-password" required className="input" /></Field>
      <SubmitButton>{labels.submit}</SubmitButton>
      <Link href="/recuperar" className="text-center text-sm font-medium text-brand-600">{labels.forgot}</Link>
    </form>
  );
}
