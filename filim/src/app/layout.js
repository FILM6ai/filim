import { Geist, Geist_Mono, Archivo, Inter } from 'next/font/google';
import './globals.css';
import FooterV2 from '@/components/V2/FooterV2';
import NavbarV2 from '@/components/V2/NavbarV2';
import Cookies from '@/components/cookies/Cookies';
import { pageMetadata, SITE_URL } from '@/utils/siteMeta';
import {
  JsonLd,
  organizationSchema,
  websiteSchema,
} from '@/utils/structuredData';

// Site-wide defaults and the home page's own metadata. Every other route
// overrides this from its own layout.
export async function generateMetadata() {
  return {
    metadataBase: new URL(SITE_URL),
    ...(await pageMetadata('home', '/')),
  };
}

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

// FILM6 V2 type: Archivo Expanded for headings (Francois picked it over Syne,
// 1 Dec - Syne's squashed "g"), Inter for text. Archivo is a variable font;
// the width axis is set to 125% (Expanded) on .font-display in globals.css.
const display = Archivo({ variable: '--font-display', subsets: ['latin'], axes: ['wdth'] });
const inter = Inter({ variable: '--font-inter', subsets: ['latin'] });

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export default function RootLayout({ children }) {
  return (
    <html lang='en'>
      <head>
        <script
          async
          src='https://www.googletagmanager.com/gtag/js?id=G-TPWW56VQRM'
        ></script>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-TPWW56VQRM', {
                page_path: window.location.pathname,
              });
            `,
          }}
        />
        <link rel='shortcut icon' href='/favicon.ico' />
        {/* Who FILM6 is, on every page. */}
        <JsonLd schemas={[organizationSchema(), websiteSchema()]} />
      </head>
      <body
        suppressHydrationWarning
        className={`${geistSans.variable} ${geistMono.variable} ${display.variable} ${inter.variable} antialiased`}
      >
        <NavbarV2 />
        {children}
        <FooterV2 />
        <Cookies />
      </body>
    </html>
  );
}
