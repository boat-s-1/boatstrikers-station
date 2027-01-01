import {
  Dela_Gothic_One,
  DotGothic16,
  Hachi_Maru_Pop,
  Kiwi_Maru,
  Klee_One,
  Kosugi_Maru,
  M_PLUS_Rounded_1c,
  RocknRoll_One,
  Yusei_Magic,
  Zen_Maru_Gothic,
} from "next/font/google";

const mplus = M_PLUS_Rounded_1c({ weight: ["400", "700"], preload: false, display: "swap", variable: "--font-mplus" });
const kosugi = Kosugi_Maru({ weight: "400", preload: false, display: "swap", variable: "--font-kosugi" });
const zen = Zen_Maru_Gothic({ weight: ["400", "700"], preload: false, display: "swap", variable: "--font-zen" });
const kiwi = Kiwi_Maru({ weight: "400", preload: false, display: "swap", variable: "--font-kiwi" });
const yusei = Yusei_Magic({ weight: "400", preload: false, display: "swap", variable: "--font-yusei" });
const klee = Klee_One({ weight: "400", preload: false, display: "swap", variable: "--font-klee" });
const dela = Dela_Gothic_One({ weight: "400", preload: false, display: "swap", variable: "--font-dela" });
const rocknroll = RocknRoll_One({ weight: "400", preload: false, display: "swap", variable: "--font-rocknroll" });
const hachi = Hachi_Maru_Pop({ weight: "400", preload: false, display: "swap", variable: "--font-hachi" });
const dot = DotGothic16({ weight: "400", preload: false, display: "swap", variable: "--font-dot" });

export const liveFontClassName = [
  mplus.variable,
  kosugi.variable,
  zen.variable,
  kiwi.variable,
  yusei.variable,
  klee.variable,
  dela.variable,
  rocknroll.variable,
  hachi.variable,
  dot.variable,
].join(" ");
