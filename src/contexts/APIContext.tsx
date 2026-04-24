import React, { createContext, ReactNode, useState, useEffect, useCallback } from "react";
import * as SecureStore from "expo-secure-store";
import { SwitchBoxAPIClient } from "../api/client";

type APIContextValue = {
  api: SwitchBoxAPIClient | null;
  reinitialize: () => Promise<void>;
};

export const APIContext = createContext<APIContextValue>({
  api: null,
  reinitialize: async () => {},
});

type Props = { children: ReactNode };

export function APIProvider(props: Props) {
  const [api, setApi] = useState<SwitchBoxAPIClient | null>(null);

  const initApi = useCallback(async () => {
    try {
      const piIp = await SecureStore.getItemAsync("piIp");
      if (!piIp) {
        setApi(null);
        return;
      }
      const portStr = (await SecureStore.getItemAsync("piPort")) || "8123";
      const piPort = parseInt(portStr, 10) || 8123;
      setApi(new SwitchBoxAPIClient(piIp, piPort));
    } catch (error) {
      console.warn("APIProvider init failed:", error);
      setApi(null);
    }
  }, []);

  useEffect(() => {
    initApi();
  }, [initApi]);

  return (
    <APIContext.Provider value={{ api, reinitialize: initApi }}>
      {props.children}
    </APIContext.Provider>
  );
}
