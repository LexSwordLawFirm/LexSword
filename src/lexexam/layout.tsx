import { Hind_Siliguri } from 'next/font/google';
import './globals.css';
import TokenManager from './TokenManager';
import ActivityTracker from './components/ActivityTracker'; // <-- NEW: ট্র্যাকার ইম্পোর্ট করা হলো

const hindSiliguri = Hind_Siliguri({
  weight: ['300', '400', '500', '600', '700'],
  subsets: ['bengali'],
  variable: '--font-hind-siliguri',
});

export const metadata = {
  title: 'LexamGo - বার কাউন্সিল ও বিজেএস প্রস্তুতি',
  description: 'বাংলাদেশ বার কাউন্সিল ও জুডিসিয়াল সার্ভিস প্রস্তুতির সেরা অনলাইন প্ল্যাটফর্ম',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="bn">
      <head>
        <style>{`
          @import url('https://fonts.maateen.me/kalpurush/font.css');
          
          body {
            font-family: 'Kalpurush', var(--font-hind-siliguri), sans-serif;
            -webkit-tap-highlight-color: transparent;
            user-select: none;
            -webkit-user-select: none;
          }

          input, textarea {
            user-select: auto;
            -webkit-user-select: auto;
          }
        `}</style>
      </head>
      <body className={`${hindSiliguri.variable} bg-[#0a1914] text-gray-200 antialiased`}>
        <TokenManager />
        <ActivityTracker /> {/* <-- NEW: গ্লোবাল ট্র্যাকার চালু করা হলো */}
        {children}
      </body>
    </html>
  );
}
