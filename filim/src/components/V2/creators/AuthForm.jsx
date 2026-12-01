'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Container, Eyebrow } from '../ui';
import { creatorApi, errorMessage, getToken, setToken } from '@/utils/creatorApi';
import { Field, Notice, SubmitButton, inputClass } from './fields';

// Sign-up and log-in for the Creator Space: one card, two modes.
const AuthForm = ({ mode }) => {
  const join = mode === 'join';
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', password: '', company: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Already logged in: straight to the space.
  useEffect(() => {
    if (getToken()) router.replace('/creators/space');
  }, [router]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await creatorApi('post', join ? '/register' : '/login', join ? form : { email: form.email, password: form.password });
      setToken(data.token);
      router.push('/creators/space');
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <main className='relative min-h-[100svh] overflow-hidden bg-ink pb-20 pt-36 text-white'>
      <div className='pointer-events-none absolute -left-40 top-10 h-[420px] w-[420px] rounded-full bg-ice/15 blur-[120px]' />
      <Container className='relative'>
        <div className='mx-auto max-w-[480px]'>
          <Eyebrow>Creator space</Eyebrow>
          <h1 className='mt-5 font-display text-[40px] font-bold leading-[1] sm:text-[52px]'>
            {join ? (
              <>
                Create your <span className='text-ice'>account.</span>
              </>
            ) : (
              <>
                Welcome <span className='text-ice'>back.</span>
              </>
            )}
          </h1>
          <p className='mt-4 font-body text-[15px] leading-[1.7] text-white/60'>
            {join
              ? 'One account for your profile and every film you present to FILM6.'
              : 'Log in to present a film and follow where your films stand.'}
          </p>

          <form onSubmit={submit} className='mt-8 space-y-5 rounded-[24px] border border-white/10 bg-panel p-7 sm:p-8'>
            {join && (
              <Field label='Your name'>
                <input className={inputClass} value={form.name} onChange={set('name')} autoComplete='name' required maxLength={80} />
              </Field>
            )}
            <Field label='Email'>
              <input className={inputClass} type='email' value={form.email} onChange={set('email')} autoComplete='email' required />
            </Field>
            <Field label='Password' hint={join ? 'At least 8 characters.' : undefined}>
              <input
                className={inputClass}
                type='password'
                value={form.password}
                onChange={set('password')}
                autoComplete={join ? 'new-password' : 'current-password'}
                required
                minLength={join ? 8 : undefined}
              />
            </Field>
            {/* Left empty by people, filled by bots. */}
            <input type='text' name='company' value={form.company} onChange={set('company')} tabIndex={-1} autoComplete='off' aria-hidden className='hidden' />
            <Notice>{error}</Notice>
            <SubmitButton busy={busy} className='w-full'>
              {join ? 'Create my account' : 'Log in'}
            </SubmitButton>
          </form>

          <p className='mt-6 text-center font-body text-[14px] text-white/55'>
            {join ? (
              <>
                Already have an account?{' '}
                <Link href='/creators/login' className='text-ice hover:underline'>
                  Log in
                </Link>
              </>
            ) : (
              <>
                New here?{' '}
                <Link href='/creators/join' className='text-ice hover:underline'>
                  Create an account
                </Link>
                <span className='mx-2 text-white/25'>·</span>
                <Link href='/contact' className='text-white/55 hover:text-white hover:underline'>
                  Forgot your password?
                </Link>
              </>
            )}
          </p>
        </div>
      </Container>
    </main>
  );
};

export default AuthForm;
