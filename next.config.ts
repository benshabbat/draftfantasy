import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  /** שלד סטטי מיידי, והנתונים החיים מוזרמים לתוכו */
  cacheComponents: true,
  partialPrefetching: true,
  /** ממואיזציה אוטומטית, אז אין useMemo ו-useCallback בקוד */
  reactCompiler: true,
  typedRoutes: true,
  redirects: async () => [{ source: "/news", destination: "/transfers", permanent: false }],
};

export default config;
