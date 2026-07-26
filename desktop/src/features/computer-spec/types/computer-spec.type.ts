export interface ComputerSpec {
  deviceType: string;
  computerName: string;
  cpuModel: string;
  cores: number;
  ramGb: number;
  serialNumber: string;
  osDetail?: string;
  arch?: string;
  os?: string;
  username?: string;
  wallpaper?: string | null;
}
