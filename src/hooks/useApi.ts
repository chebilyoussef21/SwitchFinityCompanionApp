import { useContext } from "react";
import { APIContext } from "../contexts/APIContext";

export function useSwitchBoxAPI() {
  const { api } = useContext(APIContext);
  return api;
}

export function useAPIContext() {
  return useContext(APIContext);
}
