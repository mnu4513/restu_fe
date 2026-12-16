import { createContext, useContext, useEffect, useState } from "react";
import api from "@/lib/api";
import { DEFAULT_META } from "@/lib/config";

const MetaContext = createContext(DEFAULT_META);

export function MetaProvider({ children }) {
  const [meta, setMeta] = useState(DEFAULT_META);
  useEffect(() => {
    api
      .get("/api/meta")
      .then(({ data }) => {
        // Keep defaults for rules an older API doesn't send yet.
        const pricing = { ...DEFAULT_META.pricing, ...data.pricing, delivery: { ...DEFAULT_META.pricing.delivery, ...data.pricing?.delivery } };
        setMeta({ ...DEFAULT_META, ...data, pricing });
      })
      .catch(() => {});
  }, []);
  return <MetaContext.Provider value={meta}>{children}</MetaContext.Provider>;
}

export const useMeta = () => useContext(MetaContext);

export const subCategoryLabel = (meta, category, sub) => meta.categories?.[category]?.subCategories?.[sub] || sub;
