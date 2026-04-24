import axios, { AxiosInstance } from "axios";
import { Device, Pairing, Automation, HAEntity } from "../types";

export class SwitchBoxAPIClient {
  private instance: AxiosInstance;

  constructor(piIp: string, piPort: number = 8123) {
    this.instance = axios.create({
      baseURL: `http://${piIp}:${piPort}`,
      timeout: 5000,
    });
  }

  async testConnection(): Promise<boolean> {
    try {
      const response = await this.instance.get("/api/switchbox/modules");
      return response.status === 200;
    } catch {
      return false;
    }
  }

  async getModules(): Promise<Device[]> {
    const response = await this.instance.get("/api/switchbox/modules");
    return response.data.modules;
  }

  async getPairings(): Promise<Pairing[]> {
    const response = await this.instance.get("/api/switchbox/pairings");
    return response.data.pairings;
  }

  async createPairing(device: string, slot: number, entity_id: string): Promise<Pairing> {
    const response = await this.instance.post("/api/switchbox/pairings", {
      device, slot, entity_id,
    });
    return response.data.pairing;
  }

  async deletePairing(device: string, slot: number): Promise<void> {
    await this.instance.delete(`/api/switchbox/pairings/${device}/${slot}`);
  }

  async getAutomations(): Promise<Automation[]> {
    const response = await this.instance.get("/api/switchbox/automations");
    return response.data.automations;
  }

  async createAutomation(automation: Omit<Automation, "id">): Promise<Automation> {
    const response = await this.instance.post("/api/switchbox/automations", automation);
    return response.data.automation;
  }

  async getEntities(): Promise<HAEntity[]> {
    const response = await this.instance.get("/api/switchbox/entities");
    return response.data.entities;
  }

  async resolveQR(id: string): Promise<any> {
    const response = await this.instance.get(`/api/smart_setup/r/${id}`);
    return response.data;
  }

  async callAction(action: string, params: any): Promise<any> {
    const response = await this.instance.post("/api/smart_setup/act/call", {
      action, ...params,
    });
    return response.data;
  }
}
