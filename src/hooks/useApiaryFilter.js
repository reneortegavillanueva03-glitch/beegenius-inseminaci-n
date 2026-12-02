import { useEffect, useState } from "react";
import { APIARY_FILTER_EVENT, getApiaryFilter } from "@/lib/apiaryFilter";

export default function useApiaryFilter() {
  const [value, setValue] = useState("");

  useEffect(() => {
    setValue(getApiaryFilter());
    const handler = () => setValue(getApiaryFilter());
    window.addEventListener(APIARY_FILTER_EVENT, handler);
    return () => window.removeEventListener(APIARY_FILTER_EVENT, handler);
  }, []);

  return value;
}