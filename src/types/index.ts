export interface ModuleSlot {
  slot: number;
  type: "toggle" | "button" | "potentiometer" | "motion";
  entity_id: string;
  domain: string;
  state: string;
  available: boolean;
  last_changed?: string;
}

export interface Device {
  device: string;
  connected: boolean;
  slots: ModuleSlot[];
}

export interface Pairing {
  device: string;
  slot: number;
  entity_id: string;
}

export interface AutomationSource {
  device: string;
  slot: number;
  module_type: string;
  trigger_type: string;
}

export interface AutomationTarget {
  entity_id?: string;
  scene?: string;
  action: string;
}

export interface Automation {
  id: string;
  name: string;
  source: AutomationSource;
  target: AutomationTarget;
  enabled: boolean;
  description: string;
}

export interface HAEntity {
  entity_id: string;
  name: string;
  domain: string;
  state: string;
  icon?: string;
}

export interface AppSettings {
  piIp: string;
  piPort: number;
}
