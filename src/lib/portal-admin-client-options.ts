import type { PortalAdminClientRecord } from "@/lib/portal-types";

export function buildPortalAdminClientOptions(clients: PortalAdminClientRecord[]) {
  return clients.map((client) => ({
    clientId: client.clientId,
    label: `${client.fullName} • ${client.participantCode} • ${client.clientId}`,
  }));
}