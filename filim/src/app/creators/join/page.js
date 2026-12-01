import AuthForm from '@/components/V2/creators/AuthForm';

export const metadata = { title: 'Join the Creator Space | FILM6', robots: { index: false } };

export default function Page() {
  return <AuthForm mode='join' />;
}
