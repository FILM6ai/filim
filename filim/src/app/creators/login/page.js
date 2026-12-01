import AuthForm from '@/components/V2/creators/AuthForm';

export const metadata = { title: 'Log in | FILM6 Creator Space', robots: { index: false } };

export default function Page() {
  return <AuthForm mode='login' />;
}
