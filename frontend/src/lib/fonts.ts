import { Plus_Jakarta_Sans } from "next/font/google";

// TODO(brand): Groteska font files are not yet in frontend/public/fonts/ (see
// CLAUDE.md section 4 and 10). Once they land, replace this with:
//
//   import localFont from "next/font/local";
//   export const brandFont = localFont({
//     src: [
//       { path: "../../public/fonts/Groteska-Regular.woff2", weight: "400", style: "normal" },
//       { path: "../../public/fonts/Groteska-Bold.woff2", weight: "700", style: "normal" },
//     ],
//     variable: "--font-brand",
//     display: "swap",
//   });
//
// Until then, Plus Jakarta Sans is the fallback.
export const brandFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-brand",
  display: "swap",
});
