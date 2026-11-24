import { Suspense } from "react";
import { Fraunces, Figtree } from "next/font/google";
import Loader from "../components/Loader";
import NavigationLoader from "../components/NavigationLoader";
import "./globals.css";


const display = Fraunces({ subsets: ["latin"], variable: "--font-display", weight: ["400", "600"] });
const body = Figtree({ subsets: ["latin"], variable: "--font-body" });

export const metadata = {
  title: "Sakoon",
  description: "Private online consultations with verified psychologists.",
  icons: {
    icon: "/sakoon_logo.jfif",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <Suspense fallback={null}>
          <NavigationLoader />
        </Suspense>
        <Suspense fallback={<Loader text="Loading Sakoon..." />}>
          {children}
        </Suspense>
      </body>
    </html>
  );
}