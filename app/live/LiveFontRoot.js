import { liveFontClassName } from "./fonts";

export default function LiveFontRoot({ children }) {
  return <div className={liveFontClassName}>{children}</div>;
}
