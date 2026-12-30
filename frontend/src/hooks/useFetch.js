import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "@/lib/api";
export function useFetch(fetcher, deps = []) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const refetch = useCallback(() => {
        setLoading(true);
        setError("");
        return fetcher()
            .then((res) => setData(res))
            .catch((err) => setError(getErrorMessage(err, "Failed to load data")))
            .finally(() => setLoading(false));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);
    useEffect(() => {
        refetch();
    }, [refetch]);
    return { data, setData, loading, error, refetch };
}
